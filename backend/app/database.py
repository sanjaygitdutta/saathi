from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from typing import Any, Iterator, Optional

from .config import ALLOW_DEMO_SEED, DB_PATH, IS_PRODUCTION
from .security import generate_secure_token, hash_secret, verify_secret
from .seed_data import CURATED_SAFE_HAVENS, generate_seed_incidents, infer_city_id


def _ensure_db_dir() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)


@contextmanager
def get_connection() -> Iterator[sqlite3.Connection]:
    _ensure_db_dir()
    conn = sqlite3.connect(str(DB_PATH), timeout=5.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA busy_timeout=5000;")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS incidents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                city_id TEXT NOT NULL,
                lat REAL NOT NULL,
                lng REAL NOT NULL,
                category TEXT NOT NULL,
                severity INTEGER NOT NULL,
                time_of_day TEXT NOT NULL,
                description TEXT NOT NULL,
                source TEXT NOT NULL,
                reported_at TEXT NOT NULL,
                verified INTEGER NOT NULL DEFAULT 0,
                is_positive INTEGER NOT NULL DEFAULT 0,
                confirmations INTEGER NOT NULL DEFAULT 0,
                resolve_votes INTEGER NOT NULL DEFAULT 0,
                resolved INTEGER NOT NULL DEFAULT 0,
                reporter_hash TEXT NOT NULL DEFAULT ''
            );

            CREATE INDEX IF NOT EXISTS idx_incidents_city ON incidents(city_id);
            CREATE INDEX IF NOT EXISTS idx_incidents_lat_lng ON incidents(lat, lng);

            CREATE TABLE IF NOT EXISTS incident_votes (
                incident_id INTEGER NOT NULL,
                voter_hash TEXT NOT NULL,
                vote_type TEXT NOT NULL,
                created_at TEXT NOT NULL,
                PRIMARY KEY (incident_id, voter_hash, vote_type)
            );

            CREATE TABLE IF NOT EXISTS safe_havens (
                id TEXT PRIMARY KEY,
                city_id TEXT NOT NULL,
                name TEXT NOT NULL,
                kind TEXT NOT NULL,
                lat REAL NOT NULL,
                lng REAL NOT NULL,
                address TEXT NOT NULL,
                phone TEXT,
                open_24x7 INTEGER NOT NULL DEFAULT 1
            );

            CREATE INDEX IF NOT EXISTS idx_havens_city ON safe_havens(city_id);
            CREATE INDEX IF NOT EXISTS idx_havens_lat_lng ON safe_havens(lat, lng);

            CREATE TABLE IF NOT EXISTS checkins (
                id TEXT PRIMARY KEY,
                owner_hash TEXT NOT NULL DEFAULT '',
                contact_name TEXT NOT NULL,
                contact_phone TEXT NOT NULL,
                destination_name TEXT NOT NULL,
                expected_minutes INTEGER NOT NULL,
                origin_lat REAL NOT NULL,
                origin_lng REAL NOT NULL,
                status TEXT NOT NULL,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS live_trips (
                id TEXT PRIMARY KEY,
                owner_hash TEXT NOT NULL DEFAULT '',
                walker_name TEXT NOT NULL,
                city_name TEXT NOT NULL,
                origin_name TEXT NOT NULL,
                destination_name TEXT NOT NULL,
                safety_score INTEGER NOT NULL,
                eta_minutes REAL NOT NULL,
                progress_pct INTEGER NOT NULL DEFAULT 0,
                current_lat REAL NOT NULL,
                current_lng REAL NOT NULL,
                route_coordinates_json TEXT NOT NULL,
                nearest_haven_name TEXT,
                status TEXT NOT NULL DEFAULT 'active',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                expires_at TEXT NOT NULL DEFAULT ''
            );
            """
        )

        # Safe schema migrations for existing DBs
        inc_cols = [r["name"] for r in conn.execute("PRAGMA table_info(incidents)").fetchall()]
        if "confirmations" not in inc_cols:
            conn.execute("ALTER TABLE incidents ADD COLUMN confirmations INTEGER NOT NULL DEFAULT 0")
        if "resolve_votes" not in inc_cols:
            conn.execute("ALTER TABLE incidents ADD COLUMN resolve_votes INTEGER NOT NULL DEFAULT 0")
        if "resolved" not in inc_cols:
            conn.execute("ALTER TABLE incidents ADD COLUMN resolved INTEGER NOT NULL DEFAULT 0")
        if "reporter_hash" not in inc_cols:
            conn.execute("ALTER TABLE incidents ADD COLUMN reporter_hash TEXT NOT NULL DEFAULT ''")
        if "flag_count" not in inc_cols:
            conn.execute("ALTER TABLE incidents ADD COLUMN flag_count INTEGER NOT NULL DEFAULT 0")
        if "hidden" not in inc_cols:
            conn.execute("ALTER TABLE incidents ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0")

        ci_cols = [r["name"] for r in conn.execute("PRAGMA table_info(checkins)").fetchall()]
        if "owner_hash" not in ci_cols:
            conn.execute("ALTER TABLE checkins ADD COLUMN owner_hash TEXT NOT NULL DEFAULT ''")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_checkins_owner ON checkins(owner_hash)")

        tr_cols = [r["name"] for r in conn.execute("PRAGMA table_info(live_trips)").fetchall()]
        if "owner_hash" not in tr_cols:
            conn.execute("ALTER TABLE live_trips ADD COLUMN owner_hash TEXT NOT NULL DEFAULT ''")
        if "expires_at" not in tr_cols:
            conn.execute("ALTER TABLE live_trips ADD COLUMN expires_at TEXT NOT NULL DEFAULT ''")

        # Upsert curated global & Indian safe havens (non-destructive on existing DBs)
        conn.executemany(
            """
            INSERT OR IGNORE INTO safe_havens (id, city_id, name, kind, lat, lng, address, phone, open_24x7)
            VALUES (:id, :city_id, :name, :kind, :lat, :lng, :address, :phone, 1)
            """,
            CURATED_SAFE_HAVENS,
        )

        # Legal & accuracy safeguard:
        # - In production (ALLOW_DEMO_SEED=False), NEVER seed synthetic crime/harassment reports and hide any stale demo rows.
        # - In local development/demo (ALLOW_DEMO_SEED=True), seed deterministic demo clusters for testing.
        if ALLOW_DEMO_SEED:
            existing_cities = {
                r["city_id"]
                for r in conn.execute("SELECT DISTINCT city_id FROM incidents").fetchall()
            }
            seed_rows = [row for row in generate_seed_incidents() if row["city_id"] not in existing_cities]
            if seed_rows:
                conn.executemany(
                    """
                    INSERT INTO incidents (
                        city_id, lat, lng, category, severity, time_of_day,
                        description, source, reported_at, verified, is_positive,
                        confirmations, resolve_votes, resolved, reporter_hash, flag_count, hidden
                    )
                    VALUES (
                        :city_id, :lat, :lng, :category, :severity, :time_of_day,
                        :description, :source, :reported_at, :verified, :is_positive,
                        0, 0, 0, '', 0, 0
                    )
                    """,
                    seed_rows,
                )
        elif IS_PRODUCTION:
            # Ensure no synthetic demo reports leak into production if a dev DB is reused
            conn.execute(
                """
                UPDATE incidents
                SET hidden = 1
                WHERE source NOT IN ('Anonymous Community Report')
                """
            )


def get_city_counts() -> tuple[dict[str, int], dict[str, int]]:
    with get_connection() as conn:
        inc_rows = conn.execute(
            "SELECT city_id, COUNT(*) AS cnt FROM incidents WHERE is_positive = 0 AND COALESCE(resolved, 0) = 0 AND COALESCE(hidden, 0) = 0 GROUP BY city_id"
        ).fetchall()
        haven_rows = conn.execute(
            "SELECT city_id, COUNT(*) AS cnt FROM safe_havens GROUP BY city_id"
        ).fetchall()
    return (
        {r["city_id"]: r["cnt"] for r in inc_rows},
        {r["city_id"]: r["cnt"] for r in haven_rows},
    )


def query_incidents_in_bbox(
    min_lat: float,
    max_lat: float,
    min_lng: float,
    max_lng: float,
    include_positive: bool = True,
    include_resolved: bool = False,
    limit: int = 500,
) -> list[dict[str, Any]]:
    sql = """
        SELECT * FROM incidents
        WHERE lat BETWEEN ? AND ?
          AND lng BETWEEN ? AND ?
          AND COALESCE(hidden, 0) = 0
    """
    if not include_positive:
        sql += " AND is_positive = 0"
    if not include_resolved:
        sql += " AND COALESCE(resolved, 0) = 0"
    sql += " ORDER BY severity DESC, reported_at DESC LIMIT ?"

    with get_connection() as conn:
        rows = conn.execute(sql, (min_lat, max_lat, min_lng, max_lng, limit)).fetchall()
    return [_row_to_incident(r) for r in rows]


def query_incidents_by_city(city_id: Optional[str] = None, limit: int = 350) -> list[dict[str, Any]]:
    with get_connection() as conn:
        if city_id and city_id != "all":
            rows = conn.execute(
                "SELECT * FROM incidents WHERE city_id = ? AND COALESCE(hidden, 0) = 0 ORDER BY COALESCE(resolved, 0) ASC, reported_at DESC LIMIT ?",
                (city_id, limit),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM incidents WHERE COALESCE(hidden, 0) = 0 ORDER BY COALESCE(resolved, 0) ASC, reported_at DESC LIMIT ?",
                (limit,),
            ).fetchall()
    return [_row_to_incident(r) for r in rows]


def insert_incident(
    lat: float,
    lng: float,
    category: str,
    severity: int,
    time_of_day: str,
    description: str,
    city_id: Optional[str] = None,
    reporter_hash: str = "",
) -> dict[str, Any]:
    resolved_city = city_id or infer_city_id(lat, lng)
    is_positive = 1 if category == "positive_patrol" else 0
    reported_at = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO incidents (
                city_id, lat, lng, category, severity, time_of_day,
                description, source, reported_at, verified, is_positive,
                confirmations, resolve_votes, resolved, reporter_hash
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, 0, ?)
            """,
            (
                resolved_city,
                lat,
                lng,
                category,
                severity,
                time_of_day,
                description.strip(),
                "Anonymous Community Report",
                reported_at,
                0,
                is_positive,
                reporter_hash,
            ),
        )
        new_id = cursor.lastrowid
        # Record initial reporter confirmation so they cannot double-confirm their own report
        if reporter_hash:
            conn.execute(
                "INSERT OR IGNORE INTO incident_votes (incident_id, voter_hash, vote_type, created_at) VALUES (?, ?, 'confirm', ?)",
                (new_id, reporter_hash, reported_at),
            )
        row = conn.execute("SELECT * FROM incidents WHERE id = ?", (new_id,)).fetchone()
    return _row_to_incident(row)


def confirm_incident(incident_id: int, voter_hash: str) -> Optional[dict[str, Any]]:
    """Deduplicated per-device confirmation; requires 3 independent confirmations to auto-verify."""
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        existing = conn.execute("SELECT * FROM incidents WHERE id = ?", (incident_id,)).fetchone()
        if not existing:
            return None

        cur = conn.execute(
            "INSERT OR IGNORE INTO incident_votes (incident_id, voter_hash, vote_type, created_at) VALUES (?, ?, 'confirm', ?)",
            (incident_id, voter_hash, now),
        )
        if cur.rowcount > 0:
            conn.execute(
                """
                UPDATE incidents
                SET confirmations = COALESCE(confirmations, 0) + 1,
                    verified = CASE WHEN COALESCE(confirmations, 0) + 1 >= 3 THEN 1 ELSE verified END,
                    resolved = 0
                WHERE id = ?
                """,
                (incident_id,),
            )
        row = conn.execute("SELECT * FROM incidents WHERE id = ?", (incident_id,)).fetchone()
    return _row_to_incident(row) if row else None


def flag_incident(incident_id: int, voter_hash: str) -> Optional[dict[str, Any]]:
    """
    Abuse / defamation moderation flag (deduplicated per device).
    Once a report receives >= 2 independent abuse flags, it is automatically hidden pending review.
    """
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        existing = conn.execute("SELECT * FROM incidents WHERE id = ?", (incident_id,)).fetchone()
        if not existing:
            return None

        cur = conn.execute(
            "INSERT OR IGNORE INTO incident_votes (incident_id, voter_hash, vote_type, created_at) VALUES (?, ?, 'flag', ?)",
            (incident_id, voter_hash, now),
        )
        new_flags = int(existing["flag_count"] or 0) + (1 if cur.rowcount > 0 else 0)
        should_hide = 1 if new_flags >= 2 else int(existing["hidden"] or 0)
        conn.execute(
            "UPDATE incidents SET flag_count = ?, hidden = ? WHERE id = ?",
            (new_flags, should_hide, incident_id),
        )
    return {
        "id": incident_id,
        "flag_count": new_flags,
        "hidden": bool(should_hide),
        "message": (
            "Report automatically hidden for moderation review."
            if should_hide
            else "Abuse flag recorded. Thank you for keeping community reports accurate."
        ),
    }


def resolve_incident(incident_id: int, voter_hash: str, resolved: bool = True) -> Optional[dict[str, Any]]:
    """
    Anti-poisoning resolve guard:
    - Verified danger zones require >= 3 independent resolve votes before being hidden.
    - Unverified reports resolve immediately if marked by original reporter, or after 2 independent votes.
    """
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        existing = conn.execute("SELECT * FROM incidents WHERE id = ?", (incident_id,)).fetchone()
        if not existing:
            return None

        if not resolved:
            # Re-opening a hazard is always allowed cleanly (favors safety)
            conn.execute("UPDATE incidents SET resolved = 0 WHERE id = ?", (incident_id,))
        else:
            is_owner = bool(existing["reporter_hash"] and existing["reporter_hash"] == voter_hash)
            is_verified = bool(existing["verified"])

            cur = conn.execute(
                "INSERT OR IGNORE INTO incident_votes (incident_id, voter_hash, vote_type, created_at) VALUES (?, ?, 'resolve', ?)",
                (incident_id, voter_hash, now),
            )
            new_votes = int(existing["resolve_votes"] or 0) + (1 if cur.rowcount > 0 else 0)
            threshold = 3 if is_verified else 2
            should_resolve = 1 if ((is_owner and not is_verified) or new_votes >= threshold) else 0

            conn.execute(
                "UPDATE incidents SET resolve_votes = ?, resolved = ? WHERE id = ?",
                (new_votes, should_resolve, incident_id),
            )

        row = conn.execute("SELECT * FROM incidents WHERE id = ?", (incident_id,)).fetchone()
    return _row_to_incident(row) if row else None


def flag_incident(incident_id: int, voter_hash: str) -> Optional[dict[str, Any]]:
    """
    Abuse / defamation moderation flag (deduplicated per device).
    Once a report receives >= 2 independent abuse flags, it is automatically hidden pending review.
    """
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        existing = conn.execute("SELECT * FROM incidents WHERE id = ?", (incident_id,)).fetchone()
        if not existing:
            return None

        cur = conn.execute(
            "INSERT OR IGNORE INTO incident_votes (incident_id, voter_hash, vote_type, created_at) VALUES (?, ?, 'flag', ?)",
            (incident_id, voter_hash, now),
        )
        new_flags = int(existing["flag_count"] or 0) + (1 if cur.rowcount > 0 else 0)
        should_hide = 1 if new_flags >= 2 else int(existing["hidden"] or 0)
        conn.execute(
            "UPDATE incidents SET flag_count = ?, hidden = ? WHERE id = ?",
            (new_flags, should_hide, incident_id),
        )
    return {
        "id": incident_id,
        "flag_count": new_flags,
        "hidden": bool(should_hide),
        "message": (
            "Report automatically hidden for moderation review."
            if should_hide
            else "Abuse flag recorded. Thank you for keeping community reports accurate."
        ),
    }


def query_havens_in_bbox(
    min_lat: float,
    max_lat: float,
    min_lng: float,
    max_lng: float,
    limit: int = 120,
) -> list[dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT * FROM safe_havens
            WHERE lat BETWEEN ? AND ?
              AND lng BETWEEN ? AND ?
            LIMIT ?
            """,
            (min_lat, max_lat, min_lng, max_lng, limit),
        ).fetchall()
    return [_row_to_haven(r) for r in rows]


def query_havens_by_city(city_id: Optional[str] = None) -> list[dict[str, Any]]:
    with get_connection() as conn:
        if city_id and city_id != "all":
            rows = conn.execute("SELECT * FROM safe_havens WHERE city_id = ?", (city_id,)).fetchall()
        else:
            rows = conn.execute("SELECT * FROM safe_havens").fetchall()
    return [_row_to_haven(r) for r in rows]


def create_checkin(
    owner_hash: str,
    contact_name: str,
    contact_phone: str,
    destination_name: str,
    expected_minutes: int,
    origin_lat: float,
    origin_lng: float,
) -> dict[str, Any]:
    cid = f"chk_{generate_secure_token(18)}"
    now = datetime.now(timezone.utc)
    expires = now + timedelta(minutes=expected_minutes)
    with get_connection() as conn:
        # Auto-purge stale check-ins older than 48 hours
        cutoff = (now - timedelta(hours=48)).isoformat()
        conn.execute("DELETE FROM checkins WHERE created_at < ?", (cutoff,))
        conn.execute(
            """
            INSERT INTO checkins (
                id, owner_hash, contact_name, contact_phone, destination_name, expected_minutes,
                origin_lat, origin_lng, status, created_at, expires_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
            """,
            (
                cid,
                owner_hash,
                contact_name.strip(),
                contact_phone.strip(),
                destination_name.strip(),
                expected_minutes,
                origin_lat,
                origin_lng,
                now.isoformat(),
                expires.isoformat(),
            ),
        )
        row = conn.execute("SELECT * FROM checkins WHERE id = ?", (cid,)).fetchone()
    return _row_to_checkin(row)


def list_checkins(owner_hash: str, limit: int = 10) -> list[dict[str, Any]]:
    """Strictly scoped to the authenticated device's owner_hash."""
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM checkins WHERE owner_hash = ? ORDER BY created_at DESC LIMIT ?",
            (owner_hash, limit),
        ).fetchall()
    return [_row_to_checkin(r) for r in rows]


def extend_checkin(checkin_id: str, owner_hash: str, add_minutes: int = 5) -> Optional[dict[str, Any]]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM checkins WHERE id = ?", (checkin_id,)).fetchone()
        if not row:
            return None
        if not row["owner_hash"] or row["owner_hash"] != owner_hash:
            raise PermissionError("Not authorized to modify this check-in.")
        cur_exp = datetime.fromisoformat(row["expires_at"].replace("Z", "+00:00"))
        base = max(cur_exp, datetime.now(timezone.utc))
        new_exp = base + timedelta(minutes=add_minutes)
        new_expected = int(row["expected_minutes"]) + add_minutes
        conn.execute(
            "UPDATE checkins SET expires_at = ?, expected_minutes = ?, status = 'active' WHERE id = ?",
            (new_exp.isoformat(), new_expected, checkin_id),
        )
        updated = conn.execute("SELECT * FROM checkins WHERE id = ?", (checkin_id,)).fetchone()
    return _row_to_checkin(updated) if updated else None


def update_checkin_status(checkin_id: str, owner_hash: str, status: str) -> Optional[dict[str, Any]]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM checkins WHERE id = ?", (checkin_id,)).fetchone()
        if not row:
            return None
        if not row["owner_hash"] or row["owner_hash"] != owner_hash:
            raise PermissionError("Not authorized to modify this check-in.")
        conn.execute("UPDATE checkins SET status = ? WHERE id = ?", (status, checkin_id))
        updated = conn.execute("SELECT * FROM checkins WHERE id = ?", (checkin_id,)).fetchone()
    return _row_to_checkin(updated) if updated else None


def _purge_expired_trips(conn: sqlite3.Connection) -> None:
    now_iso = datetime.now(timezone.utc).isoformat()
    conn.execute("DELETE FROM live_trips WHERE expires_at != '' AND expires_at < ?", (now_iso,))


def create_live_trip(
    walker_name: str,
    city_name: str,
    origin_name: str,
    destination_name: str,
    safety_score: int,
    eta_minutes: float,
    current_lat: float,
    current_lng: float,
    route_coordinates: list[list[float]],
    nearest_haven_name: Optional[str] = None,
) -> dict[str, Any]:
    """Create a 192-bit read-only share ID + separate 192-bit owner write token with 12h auto-expiry."""
    tid = f"trp_{generate_secure_token(24)}"
    owner_token = generate_secure_token(24)
    owner_hash = hash_secret(owner_token)
    now = datetime.now(timezone.utc)
    expires = now + timedelta(hours=12)

    coords = route_coordinates[:500]
    if len(coords) > 160:
        step = max(1, len(coords) // 140)
        coords = coords[::step] + [coords[-1]]
    with get_connection() as conn:
        _purge_expired_trips(conn)
        conn.execute(
            """
            INSERT INTO live_trips (
                id, owner_hash, walker_name, city_name, origin_name, destination_name,
                safety_score, eta_minutes, progress_pct, current_lat, current_lng,
                route_coordinates_json, nearest_haven_name, status, created_at, updated_at, expires_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 'active', ?, ?, ?)
            """,
            (
                tid,
                owner_hash,
                walker_name.strip() or "Saathi User",
                city_name.strip() or "Worldwide",
                origin_name.strip(),
                destination_name.strip(),
                safety_score,
                eta_minutes,
                current_lat,
                current_lng,
                json.dumps(coords),
                nearest_haven_name,
                now.isoformat(),
                now.isoformat(),
                expires.isoformat(),
            ),
        )
        row = conn.execute("SELECT * FROM live_trips WHERE id = ?", (tid,)).fetchone()
    trip = _row_to_trip(row)
    trip["owner_token"] = owner_token
    return trip


def update_live_trip(
    trip_id: str,
    owner_token: Optional[str],
    current_lat: float,
    current_lng: float,
    eta_minutes: float,
    progress_pct: int,
    status: str,
    nearest_haven_name: Optional[str] = None,
) -> Optional[dict[str, Any]]:
    now = datetime.now(timezone.utc)
    with get_connection() as conn:
        _purge_expired_trips(conn)
        existing = conn.execute("SELECT * FROM live_trips WHERE id = ?", (trip_id,)).fetchone()
        if not existing:
            return None
        if not verify_secret(owner_token, existing["owner_hash"]):
            raise PermissionError("Invalid or missing trip owner token (X-Owner-Token).")

        # Shorten retention to 2 hours once the walker safely arrives
        next_exp = existing["expires_at"]
        if status == "arrived":
            next_exp = (now + timedelta(hours=2)).isoformat()

        conn.execute(
            """
            UPDATE live_trips
            SET current_lat = ?, current_lng = ?, eta_minutes = ?, progress_pct = ?,
                status = ?, nearest_haven_name = COALESCE(?, nearest_haven_name),
                updated_at = ?, expires_at = ?
            WHERE id = ?
            """,
            (current_lat, current_lng, eta_minutes, progress_pct, status, nearest_haven_name, now.isoformat(), next_exp, trip_id),
        )
        row = conn.execute("SELECT * FROM live_trips WHERE id = ?", (trip_id,)).fetchone()
    return _row_to_trip(row) if row else None


def get_live_trip(trip_id: str) -> Optional[dict[str, Any]]:
    with get_connection() as conn:
        _purge_expired_trips(conn)
        row = conn.execute("SELECT * FROM live_trips WHERE id = ?", (trip_id,)).fetchone()
    return _row_to_trip(row) if row else None


def _row_to_incident(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "city_id": row["city_id"],
        "lat": row["lat"],
        "lng": row["lng"],
        "category": row["category"],
        "severity": row["severity"],
        "time_of_day": row["time_of_day"],
        "description": row["description"],
        "source": row["source"],
        "reported_at": row["reported_at"],
        "verified": bool(row["verified"]),
        "is_positive": bool(row["is_positive"]),
        "confirmations": int(row["confirmations"] or 0),
        "resolve_votes": int(row["resolve_votes"] or 0),
        "resolved": bool(row["resolved"] or 0),
    }


def _row_to_haven(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "city_id": row["city_id"],
        "name": row["name"],
        "kind": row["kind"],
        "lat": row["lat"],
        "lng": row["lng"],
        "address": row["address"],
        "phone": row["phone"],
        "open_24x7": bool(row["open_24x7"]),
    }


def _row_to_checkin(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "contact_name": row["contact_name"],
        "contact_phone": row["contact_phone"],
        "destination_name": row["destination_name"],
        "expected_minutes": int(row["expected_minutes"]),
        "status": row["status"],
        "created_at": row["created_at"],
        "expires_at": row["expires_at"],
    }


def _row_to_trip(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "walker_name": row["walker_name"],
        "city_name": row["city_name"],
        "origin_name": row["origin_name"],
        "destination_name": row["destination_name"],
        "safety_score": int(row["safety_score"]),
        "eta_minutes": float(row["eta_minutes"]),
        "progress_pct": int(row["progress_pct"]),
        "current_lat": float(row["current_lat"]),
        "current_lng": float(row["current_lng"]),
        "route_coordinates": json.loads(row["route_coordinates_json"] or "[]"),
        "nearest_haven_name": row["nearest_haven_name"],
        "status": row["status"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
        "expires_at": row["expires_at"] or None,
    }

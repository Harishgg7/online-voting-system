import os
import sqlite3

DB_PATH = "database/voting.db"

def get_connection():
    # Create directory if not exists
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn
def get_user_by_aadhaar(aadhaar: str):
    conn = get_connection()
    c = conn.cursor()
    c.execute("SELECT * FROM users WHERE aadhar = ?", (aadhaar,))
    user = c.fetchone()
    conn.close()
    return user

def create_tables():
    print("Creating tables if they don't exist...")
    conn = get_connection()
    c = conn.cursor()

    c.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        aadhar TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        voter_id TEXT UNIQUE NOT NULL,
        voting_status TEXT DEFAULT 'Not Voted'
    )
    """)

    c.execute("""
    CREATE TABLE IF NOT EXISTS parties (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        symbol_url TEXT NOT NULL,
        history TEXT,
        agenda TEXT
    )
    """)

    c.execute("""
    CREATE TABLE IF NOT EXISTS candidates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        party_id INTEGER NOT NULL,
        photo_url TEXT NOT NULL,
        FOREIGN KEY(party_id) REFERENCES parties(id)
    )
    """)

    c.execute("""
    CREATE TABLE IF NOT EXISTS votes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        candidate_id INTEGER NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        tx_hash TEXT,
        FOREIGN KEY(user_id) REFERENCES users(id),
        FOREIGN KEY(candidate_id) REFERENCES candidates(id)
    )
    """)

    conn.commit()
    conn.close()
    print("Tables created.")

def seed_data():
    print("Seeding database...")
    conn = get_connection()
    c = conn.cursor()

    users = [
        ("883229899463", "Harish GG", "harishgg007@gmail.com", "+91 9876543210", "XYZ1234567", "Not Voted"),
        ("22238862986", "Sibin S Koshy", "sibinskoshy7@gmail.com", "+91 9123456780", "XYZ1234568", "Not Voted"),
        ("848928374587", "Arjun S", "arjunswaminathan03@gmail.com", "+91 9012345612", "XYZ1234569", "Not Voted"),
        ("799208571975", "A Hemakeshwar", "hhemakeshwar@gmail.com", "+91 9456123780", "XYZ1234570", "Not Voted")
    ]
    for u in users:
        c.execute("INSERT OR IGNORE INTO users (aadhar, name, email, phone, voter_id, voting_status) VALUES (?, ?, ?, ?, ?, ?)", u)

    parties = [
        ("TVK", "https://placehold.co/80x80/E2E8F0/4A5568?text=VP", "Entering the politics, focusing on infrastructure and development.", "Promises to expand digital infrastructure and boost economic growth."),
        ("DMK", "https://placehold.co/80x80/E2E8F0/4A5568?text=LKD", "Currently ruling party. Previously ruled for 10 years.", "Focuses on social welfare programs, healthcare, and education reform."),
        ("ADMK", "https://placehold.co/80x80/E2E8F0/4A5568?text=JSM", "A coalition party years ago.", "Campaigns on anti-corruption, youth employment, and environmental issues."),
        ("BJP", "https://placehold.co/80x80/E2E8F0/4A5568?text=REF", "An established party with a 20-year history in state politics.", "Prioritizes agricultural support, state security, and traditional industries.")
    ]
    for p in parties:
        c.execute("INSERT OR IGNORE INTO parties (name, symbol_url, history, agenda) VALUES (?, ?, ?, ?)", p)

    candidates = [
        ("Vijay", 1, "https://placehold.co/100x100/E2E8F0/4A5568?text=AS"),
        ("Stalin", 2, "https://placehold.co/100x100/E2E8F0/4A5568?text=PP"),
        ("Palanisamy", 3, "https://placehold.co/100x100/E2E8F0/4A5568?text=SV"),
        ("Annamalai", 4, "https://placehold.co/100x100/E2E8F0/4A5568?text=DR"),
    ]
    for c_data in candidates:
        c.execute("INSERT OR IGNORE INTO candidates (name, party_id, photo_url) VALUES (?, ?, ?)", c_data)

    conn.commit()
    conn.close()
    print("Database seeded with sample data.")

if __name__ == "__main__":
    create_tables()
    seed_data()
    print("Database initialized and seeded successfully.")

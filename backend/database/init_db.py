import sys, os, random
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from app import app, db
from models import User, Attendance, Performance, Prediction
from ml_model import predictor

SUBJECTS = ['Data Structures', 'Operating Systems', 'DBMS', 'Computer Networks', 'Software Engineering']

STUDENTS = [
    ("Arjun Reddy",   "CS-A", 1),  ("Ananya Singh",  "CS-A", 2),
    ("Rohan Verma",   "CS-A", 3),  ("Priya Menon",   "CS-A", 4),
    ("Karthik Raj",   "CS-A", 5),  ("Sneha Iyer",    "CS-A", 6),
    ("Vikram Sharma", "CS-A", 7),  ("Divya Nair",    "CS-A", 8),
    ("Aditya Kumar",  "CS-A", 9),  ("Meera Pillai",  "CS-A", 10),
    ("Rahul Gupta",   "CS-B", 11), ("Pooja Desai",   "CS-B", 12),
    ("Suresh Babu",   "CS-B", 13), ("Lakshmi Reddy", "CS-B", 14),
    ("Vijay Krishna", "CS-B", 15), ("Sanjay Rao",    "CS-B", 16),
    ("Kavya Murthy",  "CS-B", 17), ("Harish Babu",   "CS-B", 18),
    ("Deepa Varma",   "CS-B", 19), ("Naveen Kumar",  "CS-B", 20),
]

# attendance range: 1-5 high, 6-15 medium, 16-20 low
ATT = [(85,95)]*5 + [(65,84)]*10 + [(40,64)]*5
# marks range: 1-5 high, 6-15 medium, 16-20 low
MRK = [(75,95)]*5 + [(55,74)]*10 + [(25,54)]*5

with app.app_context():
    db.drop_all()
    db.create_all()
    print("✓ Tables created")

    # HOD
    hod = User(name="Dr. Rajesh Kumar", email="hod@university.edu", role="hod")
    hod.set_password("hod123")
    db.session.add(hod)

    # Faculty
    f1 = User(name="Prof. Priya Sharma", email="faculty1@university.edu", role="faculty", class_name="CS-A")
    f1.set_password("faculty123")
    f2 = User(name="Prof. Amit Patel",   email="faculty2@university.edu", role="faculty", class_name="CS-B")
    f2.set_password("faculty123")
    db.session.add_all([f1, f2])
    db.session.flush()

    # Students
    for i, (name, cls, num) in enumerate(STUDENTS):
        s = User(name=name, email=f"student{num}@university.edu",
                 role="student", class_name=cls,
                 roll_number=f"CS{num:03d}", semester=3)
        s.set_password("student123")
        db.session.add(s)
        db.session.flush()

        # Attendance
        pct  = round(random.uniform(*ATT[i]), 2)
        tot  = 80
        att  = int(tot * pct / 100)
        db.session.add(Attendance(student_id=s.id, total_classes=tot,
                                   attended_classes=att, percentage=pct))

        # Marks
        lo, hi = MRK[i]
        for subj in SUBJECTS:
            i1 = round(random.uniform(lo, hi), 1)
            i2 = round(random.uniform(lo, hi), 1)
            i3 = round(random.uniform(lo, hi), 1)
            ag = round(random.uniform(lo, hi), 1)
            av = round((i1+i2+i3+ag)/4, 2)
            db.session.add(Performance(student_id=s.id, subject=subj,
                                        internal1=i1, internal2=i2, internal3=i3,
                                        assignment_score=ag, average=av))
        print(f"  ✓ {name} ({f'CS{num:03d}'}) — Att: {pct:.1f}%")

    db.session.commit()

    # Predictions
    done = predictor.predict_all_students()
    print(f"\n✅ {len(STUDENTS)} students created, {len(done)} predictions generated")
    print("\n" + "="*55)
    print("LOGIN CREDENTIALS")
    print("="*55)
    print("HOD:     hod@university.edu        / hod123")
    print("Faculty: faculty1@university.edu   / faculty123")
    print("Faculty: faculty2@university.edu   / faculty123")
    print("Student: student1@university.edu   / student123")
    print("         (student1 to student20)")
    print("="*55)
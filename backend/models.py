from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import bcrypt

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users'
    id           = db.Column(db.Integer, primary_key=True)
    name         = db.Column(db.String(100), nullable=False)
    email        = db.Column(db.String(100), unique=True, nullable=False)
    password_hash= db.Column(db.String(255), nullable=False)
    role         = db.Column(db.String(20), nullable=False)
    department   = db.Column(db.String(50), default='Computer Science')
    semester     = db.Column(db.Integer, default=3)
    class_name   = db.Column(db.String(50))
    roll_number  = db.Column(db.String(20), unique=True)
    created_at   = db.Column(db.DateTime, default=datetime.utcnow)

    attendance   = db.relationship('Attendance',  foreign_keys='Attendance.student_id',  backref='student', lazy=True, uselist=False)
    performances = db.relationship('Performance', foreign_keys='Performance.student_id', backref='student', lazy=True)
    prediction   = db.relationship('Prediction',  foreign_keys='Prediction.student_id',  backref='student', lazy=True, uselist=False)
    messages_received = db.relationship('Message', foreign_keys='Message.student_id', backref='student', lazy=True)

    def set_password(self, password):
        self.password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

    def check_password(self, password):
        return bcrypt.checkpw(password.encode('utf-8'), self.password_hash.encode('utf-8'))

    def to_dict(self):
        return {
            'id': self.id, 'name': self.name, 'email': self.email,
            'role': self.role, 'department': self.department,
            'semester': self.semester, 'class_name': self.class_name,
            'roll_number': self.roll_number
        }


class Attendance(db.Model):
    __tablename__ = 'attendance'
    id               = db.Column(db.Integer, primary_key=True)
    student_id       = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    total_classes    = db.Column(db.Integer, default=0)
    attended_classes = db.Column(db.Integer, default=0)
    percentage       = db.Column(db.Float, default=0.0)
    last_updated     = db.Column(db.DateTime, default=datetime.utcnow)

    def classes_needed_for_target(self, target=75.0):
        if self.percentage >= target:
            return 0
        if self.total_classes == 0:
            return 0
        needed = (target * self.total_classes - 100 * self.attended_classes) / (100 - target)
        return max(0, int(needed) + 1)

    def to_dict(self):
        return {
            'id': self.id, 'student_id': self.student_id,
            'total_classes': self.total_classes,
            'attended_classes': self.attended_classes,
            'percentage': round(self.percentage, 2),
            'classes_needed': self.classes_needed_for_target(),
            'last_updated': self.last_updated.isoformat() if self.last_updated else None
        }


class Performance(db.Model):
    __tablename__ = 'performance'
    id               = db.Column(db.Integer, primary_key=True)
    student_id       = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    subject          = db.Column(db.String(100), nullable=False)
    internal1        = db.Column(db.Float, default=0.0)
    internal2        = db.Column(db.Float, default=0.0)
    internal3        = db.Column(db.Float, default=0.0)
    assignment_score = db.Column(db.Float, default=0.0)
    average          = db.Column(db.Float, default=0.0)

    def to_dict(self):
        return {
            'id': self.id, 'student_id': self.student_id,
            'subject': self.subject, 'internal1': self.internal1,
            'internal2': self.internal2, 'internal3': self.internal3,
            'assignment_score': self.assignment_score, 'average': round(self.average, 2)
        }


class Prediction(db.Model):
    __tablename__ = 'predictions'
    id               = db.Column(db.Integer, primary_key=True)
    student_id       = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, unique=True)
    risk_level       = db.Column(db.String(20), default='moderate')
    confidence_score = db.Column(db.Float, default=0.0)
    attendance_score = db.Column(db.Float, default=0.0)
    marks_score      = db.Column(db.Float, default=0.0)
    overall_score    = db.Column(db.Float, default=0.0)
    suggestions      = db.Column(db.Text)
    prediction_date  = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id, 'student_id': self.student_id,
            'risk_level': self.risk_level,
            'confidence_score': round(self.confidence_score, 2),
            'attendance_score': round(self.attendance_score, 2),
            'marks_score': round(self.marks_score, 2),
            'overall_score': round(self.overall_score, 2),
            'suggestions': self.suggestions,
            'prediction_date': self.prediction_date.isoformat() if self.prediction_date else None
        }


class Message(db.Model):
    __tablename__ = 'messages'
    id           = db.Column(db.Integer, primary_key=True)
    student_id   = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    from_user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    subject      = db.Column(db.String(200))
    message      = db.Column(db.Text, nullable=False)
    is_read      = db.Column(db.Boolean, default=False)
    created_at   = db.Column(db.DateTime, default=datetime.utcnow)

    sender = db.relationship('User', foreign_keys=[from_user_id], backref='sent_messages')

    def to_dict(self):
        return {
            'id': self.id, 'student_id': self.student_id,
            'from_user_id': self.from_user_id,
            'from_user_name': self.sender.name if self.sender else 'Unknown',
            'subject': self.subject, 'message': self.message,
            'is_read': self.is_read,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
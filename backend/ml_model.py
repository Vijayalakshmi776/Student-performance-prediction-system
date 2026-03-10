from datetime import datetime

class StudentPredictor:
    def predict_student(self, attendance_pct, avg_marks):
        att_score   = min(100.0, (attendance_pct / 75.0) * 100)
        marks_score = min(100.0, (avg_marks / 50.0) * 100)
        overall     = round(att_score * 0.4 + marks_score * 0.6, 2)

        if attendance_pct >= 75 and avg_marks >= 70:
            risk        = 'safe'
            confidence  = min(95, overall)
            suggestion  = 'Great work! Maintain your attendance and marks consistently.'
        elif attendance_pct >= 65 and avg_marks >= 55:
            risk        = 'moderate'
            confidence  = min(75, overall)
            suggestion  = 'Improve attendance above 75% and aim for 70+ in next internals.'
        else:
            risk        = 'high'
            confidence  = min(85, 100 - overall + 20)
            suggestion  = 'Urgent: Attend all classes. Score minimum 60 in internals. Meet your faculty.'

        return {
            'risk_level':       risk,
            'confidence_score': round(confidence, 2),
            'attendance_score': round(att_score, 2),
            'marks_score':      round(marks_score, 2),
            'overall_score':    overall,
            'suggestions':      suggestion
        }

    def predict_all_students(self):
        from models import db, User, Attendance, Performance, Prediction
        students = User.query.filter_by(role='student').all()
        results  = []
        for s in students:
            att   = Attendance.query.filter_by(student_id=s.id).first()
            perfs = Performance.query.filter_by(student_id=s.id).all()
            if not att or not perfs:
                continue
            avg = sum(p.average for p in perfs) / len(perfs)
            pd  = self.predict_student(att.percentage, avg)

            pred = Prediction.query.filter_by(student_id=s.id).first()
            if not pred:
                pred = Prediction(student_id=s.id)
                db.session.add(pred)
            pred.risk_level       = pd['risk_level']
            pred.confidence_score = pd['confidence_score']
            pred.attendance_score = pd['attendance_score']
            pred.marks_score      = pd['marks_score']
            pred.overall_score    = pd['overall_score']
            pred.suggestions      = pd['suggestions']
            pred.prediction_date  = datetime.utcnow()
            results.append(s.id)
        db.session.commit()
        return results

predictor = StudentPredictor()
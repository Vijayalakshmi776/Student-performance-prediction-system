from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from flask_jwt_extended import JWTManager, get_jwt_identity
from datetime import datetime
import io

from config import Config
from models import db, User, Attendance, Performance, Prediction, Message
from auth import auth_bp, role_required
from ml_model import predictor

app = Flask(__name__)
app.config.from_object(Config)

CORS(app, resources={r"/api/*": {"origins": "*"}})
db.init_app(app)
jwt = JWTManager(app)
app.register_blueprint(auth_bp, url_prefix='/api/auth')

with app.app_context():
    db.create_all()
    print("✓ Database ready")
    # ── EARLY WARNING ALERTS ─────────────────────────────────────────

def generate_student_alerts(attendance, performances, prediction):
    alerts = []

    # Low attendance alert
    if attendance and attendance.percentage < 75:
        alerts.append({
            "type": "attendance",
            "level": "warning",
            "message": f"Attendance is {attendance.percentage:.1f}%. Minimum required is 75%."
        })

    # Low marks alert
    if performances:
        avg = sum(p.average for p in performances) / len(performances)
        if avg < 50:
            alerts.append({
                "type": "marks",
                "level": "danger",
                "message": f"Academic average is {avg:.1f}. Improvement required."
            })

    # Risk prediction alert
    if prediction and prediction.risk_level in ["moderate", "high"]:
        alerts.append({
            "type": "risk",
            "level": "danger" if prediction.risk_level == "high" else "warning",
            "message": f"You are classified as {prediction.risk_level.upper()} risk."
        })

    return alerts


# ── STUDENT ────────────────────────────────────────────────────────────────────

@app.route('/api/student/dashboard', methods=['GET'])
@role_required(['student'])
def student_dashboard():
    try:
        uid      = int(get_jwt_identity())
        user     = User.query.get(uid)
        att      = Attendance.query.filter_by(student_id=uid).first()
        perfs    = Performance.query.filter_by(student_id=uid).all()
        pred     = Prediction.query.filter_by(student_id=uid).first()
        msgs     = Message.query.filter_by(student_id=uid).order_by(Message.created_at.desc()).limit(10).all()
        avg      = round(sum(p.average for p in perfs) / len(perfs), 2) if perfs else 0
        alerts = generate_student_alerts(att, perfs, pred)

        return jsonify({
            'user': user.to_dict(),
            'attendance': att.to_dict() if att else None,
            'performances': [p.to_dict() for p in perfs],
            'overall_average': avg,
            'prediction': pred.to_dict() if pred else None,
            'messages': [m.to_dict() for m in msgs],
            'alerts': alerts

        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/student/messages/<int:mid>/read', methods=['PUT'])
@role_required(['student'])
def mark_read(mid):
    try:
        uid = int(get_jwt_identity())
        msg = Message.query.get(mid)
        if not msg or msg.student_id != uid:
            return jsonify({'error': 'Not found'}), 404
        msg.is_read = True
        db.session.commit()
        return jsonify({'ok': True}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ── FACULTY ────────────────────────────────────────────────────────────────────

@app.route('/api/faculty/students', methods=['GET'])
@role_required(['faculty', 'hod'])
def faculty_students():
    try:
        uid          = int(get_jwt_identity())
        faculty      = User.query.get(uid)
        risk_filter  = request.args.get('risk_level', '')
        class_filter = request.args.get('class_name', '')
        
        query = User.query.filter_by(role='student')
        if faculty.role == 'faculty' and faculty.class_name:
            query = query.filter_by(class_name=faculty.class_name)
        if class_filter:
            query = query.filter_by(class_name=class_filter)

        result = []
        for s in query.all():
            att   = Attendance.query.filter_by(student_id=s.id).first()
            perfs = Performance.query.filter_by(student_id=s.id).all()
            pred  = Prediction.query.filter_by(student_id=s.id).first()
            if risk_filter and (not pred or pred.risk_level != risk_filter):
                continue
            avg = round(sum(p.average for p in perfs) / len(perfs), 2) if perfs else 0
            result.append({
                'student': s.to_dict(),
                'attendance': att.to_dict() if att else None,
                'performances': [p.to_dict() for p in perfs],
                'overall_average': avg,
                'prediction': pred.to_dict() if pred else None
            })
        return jsonify(result), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/faculty/analytics', methods=['GET'])
@role_required(['faculty', 'hod'])
def faculty_analytics():
    try:
        uid     = int(get_jwt_identity())
        faculty = User.query.get(uid)
        query   = User.query.filter_by(role='student')
        if faculty.role == 'faculty' and faculty.class_name:
            query = query.filter_by(class_name=faculty.class_name)

        safe = moderate = high = low_att = low_marks = 0
        for s in query.all():
            pred  = Prediction.query.filter_by(student_id=s.id).first()
            att   = Attendance.query.filter_by(student_id=s.id).first()
            perfs = Performance.query.filter_by(student_id=s.id).all()
            if pred:
                if pred.risk_level == 'safe':     safe += 1
                elif pred.risk_level == 'moderate': moderate += 1
                else:                               high += 1
            if att and att.percentage < 75: low_att += 1
            if perfs and sum(p.average for p in perfs)/len(perfs) < 50: low_marks += 1

        return jsonify({
            'total_students': safe + moderate + high,
            'risk_distribution': {'safe': safe, 'moderate': moderate, 'high': high},
            'alerts': {'low_attendance': low_att, 'low_marks': low_marks}
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/faculty/send-message', methods=['POST'])
@role_required(['faculty', 'hod'])
def send_message():
    try:
        uid  = int(get_jwt_identity())
        data = request.get_json()
        sid  = data.get('student_id')
        subj = data.get('subject', '')
        text = data.get('message', '')
        if not all([sid, subj, text]):
            return jsonify({'error': 'Missing fields'}), 400
        s = User.query.filter_by(id=sid, role='student').first()
        if not s:
            return jsonify({'error': 'Student not found'}), 404
        msg = Message(student_id=sid, from_user_id=uid, subject=subj, message=text)
        db.session.add(msg)
        db.session.commit()
        return jsonify({'ok': True, 'message': msg.to_dict()}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500
    
@app.route('/api/faculty/schedule-remedial', methods=['POST'])
@role_required(['faculty'])
def schedule_remedial():
    try:
        uid = int(get_jwt_identity())
        data = request.get_json()
        student_ids = data.get('student_ids', [])
        subject = data.get('subject', '')
        date = data.get('date', '')
        time = data.get('time', '')
        
        for sid in student_ids:
            msg = Message(
                student_id=sid,
                from_user_id=uid,
                subject=f"📚 Remedial Class: {subject}",
                message=f"You are scheduled for remedial class.\n\nSubject: {subject}\nDate: {date}\nTime: {time}\n\nAttendance is mandatory."
            )
            db.session.add(msg)
        db.session.commit()
        return jsonify({'ok': True, 'count': len(student_ids)}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/faculty/messages', methods=['GET'])
@role_required(['faculty'])
def get_faculty_messages():
    try:
        uid = int(get_jwt_identity())
        messages = Message.query.filter_by(student_id=uid).order_by(
            Message.created_at.desc()
        ).all()
        return jsonify([m.to_dict() for m in messages]), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/faculty/messages/<int:mid>/read', methods=['PUT'])
@role_required(['faculty'])
def mark_faculty_message_read(mid):
    try:
        uid = int(get_jwt_identity())
        msg = Message.query.get(mid)
        if not msg or msg.student_id != uid:
            return jsonify({'error': 'Not found'}), 404
        msg.is_read = True
        db.session.commit()
        return jsonify({'ok': True}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ── HOD ─────────────────────────────────────────────────────────────────────────

@app.route('/api/hod/overview', methods=['GET'])
@role_required(['hod'])
def hod_overview():
    try:
        students  = User.query.filter_by(role='student').all()
        risk_dist = {'safe': 0, 'moderate': 0, 'high': 0}
        class_data = {}

        for s in students:
            pred  = Prediction.query.filter_by(student_id=s.id).first()
            att   = Attendance.query.filter_by(student_id=s.id).first()
            cname = s.class_name or 'Unknown'
            if pred:
                risk_dist[pred.risk_level] = risk_dist.get(pred.risk_level, 0) + 1
            if cname not in class_data:
                class_data[cname] = {'total': 0, 'safe': 0, 'moderate': 0, 'high': 0, '_atts': []}
            class_data[cname]['total'] += 1
            if pred:
                class_data[cname][pred.risk_level] += 1
            if att:
                class_data[cname]['_atts'].append(att.percentage)

        for c in class_data:
            atts = class_data[c].pop('_atts', [])
            class_data[c]['avg_attendance'] = round(sum(atts)/len(atts), 2) if atts else 0

        return jsonify({
            'total_students':  len(students),
            'risk_distribution': risk_dist,
            'class_wise_data': class_data
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/hod/export', methods=['GET'])
@role_required(['hod'])
def hod_export():
    try:
        import pandas as pd
        fmt      = request.args.get('format', 'excel')
        students = User.query.filter_by(role='student').all()
        rows = []
        for s in students:
            att   = Attendance.query.filter_by(student_id=s.id).first()
            perfs = Performance.query.filter_by(student_id=s.id).all()
            pred  = Prediction.query.filter_by(student_id=s.id).first()
            avg   = round(sum(p.average for p in perfs)/len(perfs), 2) if perfs else 0
            rows.append({
                'Roll No': s.roll_number, 'Name': s.name, 'Class': s.class_name,
                'Attendance %': round(att.percentage, 2) if att else 0,
                'Avg Marks': avg,
                'Risk Level': pred.risk_level if pred else 'N/A',
                'Overall Score': round(pred.overall_score, 2) if pred else 0
            })
        df  = pd.DataFrame(rows)
        out = io.BytesIO()
        if fmt == 'excel':
            with pd.ExcelWriter(out, engine='openpyxl') as w:
                df.to_excel(w, index=False, sheet_name='Report')
            out.seek(0)
            return send_file(out,
                mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                as_attachment=True, download_name='report.xlsx')
        else:
            from reportlab.lib.pagesizes import A4
            from reportlab.lib import colors
            from reportlab.lib.styles import getSampleStyleSheet
            from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
            from reportlab.lib.units import inch
            doc   = SimpleDocTemplate(out, pagesize=A4)
            stys  = getSampleStyleSheet()
            elems = [Paragraph('Student Performance Report', stys['Title']), Spacer(1, 0.2*inch)]
            tdata = [list(rows[0].keys())] + [list(r.values()) for r in rows]
            t     = Table(tdata)
            t.setStyle(TableStyle([
                ('BACKGROUND',(0,0),(-1,0),colors.HexColor('#7c3aed')),
                ('TEXTCOLOR',(0,0),(-1,0),colors.white),
                ('FONTNAME',(0,0),(-1,0),'Helvetica-Bold'),
                ('ALIGN',(0,0),(-1,-1),'CENTER'),
                ('GRID',(0,0),(-1,-1),0.5,colors.grey),
                ('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#ede9fe')]),
            ]))
            elems.append(t)
            doc.build(elems)
            out.seek(0)
            return send_file(out, mimetype='application/pdf',
                as_attachment=True, download_name='report.pdf')
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/hod/faculty', methods=['GET'])
@role_required(['hod'])
def get_all_faculty():
    try:
        faculty_list = User.query.filter_by(role='faculty').all()
        result = []
        for f in faculty_list:
            students = User.query.filter_by(role='student', class_name=f.class_name).all()
            result.append({
                'id': f.id,
                'name': f.name,
                'email': f.email,
                'class_name': f.class_name,
                'total_students': len(students)
            })
        return jsonify(result), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/hod/send-faculty-message', methods=['POST'])
@role_required(['hod'])
def send_faculty_message():
    try:
        uid = int(get_jwt_identity())
        data = request.get_json()
        faculty_id = data.get('faculty_id')
        subject = data.get('subject', '')
        text = data.get('message', '')
        
        if not all([faculty_id, subject, text]):
            return jsonify({'error': 'Missing fields'}), 400
        
        faculty = User.query.filter_by(id=faculty_id, role='faculty').first()
        if not faculty:
            return jsonify({'error': 'Faculty not found'}), 404
        
        msg = Message(student_id=faculty_id, from_user_id=uid, subject=subject, message=text)
        db.session.add(msg)
        db.session.commit()
        
        return jsonify({'ok': True, 'message': msg.to_dict()}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# ── HEALTH ──────────────────────────────────────────────────────────────────────

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'healthy', 'time': datetime.utcnow().isoformat()}), 200

@app.errorhandler(404)
def not_found(e):
    return jsonify({'error': 'Not found'}), 404

if __name__ == '__main__':
    print('\n' + '='*50)
    print('🚀 SPPS Backend Running')
    print('   URL : http://127.0.0.1:5000')
    print('   Test: http://127.0.0.1:5000/api/health')
    print('='*50 + '\n')
    app.run(debug=True, host='127.0.0.1', port=5000, use_reloader=False)
import os
import json
import uuid
import shutil
import time
import base64
import io
import sqlite3
from io import BytesIO
from flask import Flask, request, render_template, send_file, jsonify
from generator import generate_docx_report
from PIL import ImageGrab

app = Flask(__name__)

# Configure upload and output directories inside the workspace
WORKSPACE_DIR = os.path.dirname(os.path.abspath(__file__))
TEMP_DIR = os.path.join(WORKSPACE_DIR, 'temp_uploads')
TEMPLATE_PATH = os.path.join(WORKSPACE_DIR, 'clean_template.docx')
DATABASE_PATH = os.path.join(WORKSPACE_DIR, 'reports.db')

# Create temp uploads directory if it doesn't exist
os.makedirs(TEMP_DIR, exist_ok=True)

def init_db():
    conn = sqlite3.connect(DATABASE_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            influencer_name TEXT,
            influencer_handle TEXT,
            date_created TEXT,
            filename TEXT,
            file_path TEXT,
            payload TEXT
        )
    ''')
    conn.commit()
    conn.close()

init_db()

# In-memory queue for screenshots captured by the Chrome extension
capture_queue = {}

@app.route('/api/queue/add', methods=['POST'])
def queue_add():
    try:
        data = request.json
        if not data:
            return jsonify({'error': 'No se recibieron datos en el servidor.'}), 400
        
        item_id = str(uuid.uuid4())
        capture_queue[item_id] = {
            'id': item_id,
            'url': data.get('url', ''),
            'screenshot': data.get('screenshot', ''), # Base64 data URI
            'type': data.get('type', 'story'),
            'handle': data.get('handle', ''),
            'fullname': data.get('fullname', ''),
            'followers': data.get('followers', ''),
            'sticker_text': data.get('sticker_text', ''),
            'username': data.get('username', ''),
            'password': data.get('password', ''),
            'email': data.get('email', ''),
            'reg_method': data.get('reg_method', '')
        }
        return jsonify({'status': 'success', 'id': item_id})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/queue/add_os_capture', methods=['POST'])
def queue_add_os_capture():
    try:
        data = request.json
        if not data:
            return jsonify({'error': 'No se recibieron datos en el servidor.'}), 400
        
        # Wait 400ms for browser popup / menus to hide completely
        time.sleep(0.4)
        
        # Take screenshot of the screen
        img = ImageGrab.grab()
        buffered = io.BytesIO()
        img.save(buffered, format="PNG")
        img_str = base64.b64encode(buffered.getvalue()).decode('utf-8')
        screenshot_data_uri = f"data:image/png;base64,{img_str}"
        
        item_id = str(uuid.uuid4())
        capture_queue[item_id] = {
            'id': item_id,
            'url': data.get('url', ''),
            'screenshot': screenshot_data_uri,
            'type': data.get('type', 'story'),
            'handle': data.get('handle', ''),
            'fullname': data.get('fullname', ''),
            'followers': data.get('followers', ''),
            'sticker_text': data.get('sticker_text', ''),
            'username': data.get('username', ''),
            'password': data.get('password', ''),
            'email': data.get('email', ''),
            'reg_method': data.get('reg_method', '')
        }
        return jsonify({'status': 'success', 'id': item_id})
    except Exception as e:
        import traceback
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500

@app.route('/api/queue/list', methods=['GET'])
def queue_list():
    return jsonify(list(capture_queue.values()))

@app.route('/api/queue/claim/<item_id>', methods=['POST'])
def queue_claim(item_id):
    if item_id in capture_queue:
        item = capture_queue.pop(item_id)
        return jsonify(item)
    return jsonify({'error': 'Elemento no encontrado en la cola.'}), 404

@app.route('/api/queue/clear', methods=['POST'])
def queue_clear():
    capture_queue.clear()
    return jsonify({'status': 'success'})

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/generate', methods=['POST'])
def generate():
    # Generate a unique ID for this execution to avoid conflicts
    run_id = str(uuid.uuid4())
    run_temp_dir = os.path.join(TEMP_DIR, run_id)
    os.makedirs(run_temp_dir, exist_ok=True)
    
    try:
        # 1. Parse JSON data from the form
        form_data_str = request.form.get('data')
        if not form_data_str:
            return jsonify({'error': 'No se recibieron datos del formulario.'}), 400
            
        data = json.loads(form_data_str)
        
        # 2. Save uploaded files to the temp directory and build the image_paths dict
        image_paths = {}
        
        # Handle general profile images
        if 'profile_img' in request.files:
            file = request.files['profile_img']
            if file.filename != '':
                path = os.path.join(run_temp_dir, 'profile.png')
                file.save(path)
                image_paths['profile_img'] = path
                
        if 'facebook_profile_img' in request.files:
            file = request.files['facebook_profile_img']
            if file.filename != '':
                path = os.path.join(run_temp_dir, 'facebook_profile.png')
                file.save(path)
                image_paths['facebook_profile_img'] = path
                
        # Handle per-promotion images
        promotions = data.get('promotions', [])
        for idx in range(len(promotions)):
            # Story/Post image
            key_img = f'promo_{idx}_img'
            if key_img in request.files:
                file = request.files[key_img]
                if file.filename != '':
                    path = os.path.join(run_temp_dir, f'promo_{idx}_main.png')
                    file.save(path)
                    image_paths[key_img] = path
                    
            # Registration/secondary image
            key_reg = f'promo_{idx}_reg_img'
            if key_reg in request.files:
                file = request.files[key_reg]
                if file.filename != '':
                    path = os.path.join(run_temp_dir, f'promo_{idx}_reg.png')
                    file.save(path)
                    image_paths[key_reg] = path
                    
            # Login image
            key_login = f'promo_{idx}_login_img'
            if key_login in request.files:
                file = request.files[key_login]
                if file.filename != '':
                    path = os.path.join(run_temp_dir, f'promo_{idx}_login.png')
                    file.save(path)
                    image_paths[key_login] = path
                    
            # Chat image
            key_chat = f'promo_{idx}_chat_img'
            if key_chat in request.files:
                file = request.files[key_chat]
                if file.filename != '':
                    path = os.path.join(run_temp_dir, f'promo_{idx}_chat.png')
                    file.save(path)
                    image_paths[key_chat] = path

            # Handle extra screenshots
            for file_key in request.files:
                prefix = f'promo_{idx}_extra_'
                if file_key.startswith(prefix):
                    file = request.files[file_key]
                    if file.filename != '':
                        # e.g. file_key: promo_X_extra_Y_img
                        # We parse out the extraId to form a clean filename
                        parts = file_key.split('_')
                        extra_id = parts[3] if len(parts) > 3 else 'file'
                        path = os.path.join(run_temp_dir, f'promo_{idx}_extra_{extra_id}.png')
                        file.save(path)
                        image_paths[file_key] = path

        # 3. Generate the report
        influencer_fullname = data.get('influencer_fullname', 'Informe').strip()
        filename_clean = "".join(x for x in influencer_fullname if x.isalnum() or x in " -_").strip()
        output_filename = f"PROMOCION JUEGO ONLINE NO AUTORIZADO - {filename_clean}.docx"
        
        # Save directly to workspace directory under 'Informes Generados'
        generated_dir = os.path.join(WORKSPACE_DIR, 'Informes Generados')
        os.makedirs(generated_dir, exist_ok=True)
        output_path = os.path.join(generated_dir, output_filename)
        
        generate_docx_report(data, image_paths, TEMPLATE_PATH, output_path)
        
        # Save metadata to database
        try:
            conn = sqlite3.connect(DATABASE_PATH)
            cursor = conn.cursor()
            cursor.execute('''
                INSERT INTO reports (influencer_name, influencer_handle, date_created, filename, file_path, payload)
                VALUES (?, ?, ?, ?, ?, ?)
            ''', (
                data.get('influencer_fullname', '').strip(),
                data.get('influencer_handle', '').strip(),
                time.strftime('%d/%m/%Y %H:%M:%S'),
                output_filename,
                output_path,
                json.dumps(data)
            ))
            conn.commit()
            conn.close()
        except Exception as db_err:
            print(f"Database error: {db_err}")
        
        # 4. Read generated file into memory
        with open(output_path, 'rb') as f:
            file_data = BytesIO(f.read())
            
        file_data.seek(0)
        
        # 5. Clean up temp folder for this run immediately to free space
        shutil.rmtree(run_temp_dir, ignore_errors=True)
        
        # 6. Send file to browser
        return send_file(
            file_data,
            mimetype='application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            as_attachment=True,
            download_name=output_filename
        )
        
    except Exception as e:
        # Clean up temp folder in case of error
        shutil.rmtree(run_temp_dir, ignore_errors=True)
        import traceback
        print(traceback.format_exc())
        return jsonify({'error': f'Error interno en el servidor: {str(e)}'}), 500

@app.route('/api/reports/list', methods=['GET'])
def reports_list():
    try:
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        cursor.execute('SELECT id, influencer_name, influencer_handle, date_created, filename, file_path, payload FROM reports ORDER BY id DESC')
        rows = cursor.fetchall()
        conn.close()
        
        results = []
        for r in rows:
            results.append({
                'id': r[0],
                'influencer_name': r[1],
                'influencer_handle': r[2],
                'date_created': r[3],
                'filename': r[4],
                'file_path': r[5],
                'payload': r[6]
            })
        return jsonify(results)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/reports/download/<int:report_id>', methods=['GET'])
def reports_download(report_id):
    try:
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        cursor.execute('SELECT filename, file_path FROM reports WHERE id = ?', (report_id,))
        row = cursor.fetchone()
        conn.close()
        
        if row:
            filename, file_path = row
            if os.path.exists(file_path):
                return send_file(file_path, as_attachment=True, download_name=filename)
            else:
                return jsonify({'error': 'El archivo físico del informe no se encuentra en la carpeta local.'}), 404
        return jsonify({'error': 'Registro no encontrado en el historial.'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/reports/delete/<int:report_id>', methods=['POST'])
def reports_delete(report_id):
    try:
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        cursor.execute('SELECT file_path FROM reports WHERE id = ?', (report_id,))
        row = cursor.fetchone()
        
        if row:
            file_path = row[0]
            # Try to physically remove the generated file from disk
            try:
                if os.path.exists(file_path):
                    os.remove(file_path)
            except Exception as file_err:
                print(f"Error removing file from disk: {file_err}")
                
            cursor.execute('DELETE FROM reports WHERE id = ?', (report_id,))
            conn.commit()
            conn.close()
            return jsonify({'status': 'success'})
            
        conn.close()
        return jsonify({'error': 'Registro no encontrado.'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    # Start on port 5000, accepting connections from local network (0.0.0.0)
    app.run(host='0.0.0.0', debug=True, port=5000)

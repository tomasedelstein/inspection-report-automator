document.addEventListener('DOMContentLoaded', () => {
    // Form and UI elements
    const form = document.getElementById('reportForm');
    const originType = document.getElementById('originType');
    const originExpedienteFields = document.getElementById('originExpedienteFields');
    const originFiscaliaFields = document.getElementById('originFiscaliaFields');
    const facebookLinkToggle = document.getElementById('facebookLinkToggle');
    const hasFiscaliaExtraIntro = document.getElementById('hasFiscaliaExtraIntro');
    const facebookFields = document.getElementById('facebookFields');
    const btnAddPromotion = document.getElementById('btnAddPromotion');
    const promotionsList = document.getElementById('promotionsList');
    const btnSubmit = document.getElementById('btnSubmit');
    const loadingIndicator = document.getElementById('loadingIndicator');

    let promoCount = 0;

    // Set today's date in local format as default in Date fields
    const today = new Date();
    const options = { day: 'numeric', month: 'long', year: 'numeric' };
    const formattedDate = today.toLocaleDateString('es-AR', options);
    
    document.getElementById('fechaDeteccion').value = formattedDate;
    document.getElementById('fechaRelevamiento').value = formattedDate;

    // Setup interactive glowing spheres following cursor movement slightly
    document.addEventListener('mousemove', (e) => {
        const x = e.clientX / window.innerWidth;
        const y = e.clientY / window.innerHeight;
        
        document.getElementById('glowSphere1').style.transform = `translate(${x * 30}px, ${y * 30}px)`;
        document.getElementById('glowSphere2').style.transform = `translate(${-x * 30}px, ${-y * 30}px)`;
    });

    // Handle Origin Type Toggle
    originType.addEventListener('change', () => {
        const val = originType.value;
        
        // Reset dynamic visibility
        originExpedienteFields.classList.add('hidden');
        originFiscaliaFields.classList.add('hidden');
        facebookLinkToggle.classList.add('hidden');
        facebookFields.classList.add('hidden');
        
        if (val === 'expediente') {
            originExpedienteFields.classList.remove('hidden');
            document.getElementById('expedienteCode').required = true;
            document.getElementById('notaCode').required = false;
            document.getElementById('fiscaliaCase').required = false;
        } else if (val === 'fiscalia') {
            originFiscaliaFields.classList.remove('hidden');
            facebookLinkToggle.classList.remove('hidden');
            document.getElementById('expedienteCode').required = false;
            document.getElementById('notaCode').required = true;
            document.getElementById('fiscaliaCase').required = true;
            
            if (hasFiscaliaExtraIntro.checked) {
                facebookFields.classList.remove('hidden');
            }
        } else {
            // Monitoreo
            document.getElementById('expedienteCode').required = false;
            document.getElementById('notaCode').required = false;
            document.getElementById('fiscaliaCase').required = false;
        }
    });

    // Handle Facebook Extra Fields Toggle
    hasFiscaliaExtraIntro.addEventListener('change', () => {
        if (hasFiscaliaExtraIntro.checked && originType.value === 'fiscalia') {
            facebookFields.classList.remove('hidden');
            document.getElementById('facebookProfileName').required = true;
            document.getElementById('facebookProfileUrl').required = true;
        } else {
            facebookFields.classList.add('hidden');
            document.getElementById('facebookProfileName').required = false;
            document.getElementById('facebookProfileUrl').required = false;
        }
    });

    // Auto-detect gender from full name heuristics
    const influencerFullnameInput = document.getElementById('influencerFullname');
    const influencerGenderSelect = document.getElementById('influencerGender');

    function guessGender(name) {
        if (!name) return null;
        const cleanName = name.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        const firstWord = cleanName.split(/\s+/)[0];
        
        const maleNames = ['alan', 'juan', 'pedro', 'carlos', 'lucas', 'mateo', 'santiago', 'franco', 'enzo', 'bruno', 'hugo', 'diego', 'marcos', 'tomas', 'nicolas', 'alejandro', 'daniel', 'rodrigo', 'sebastian', 'lautaro', 'agustin', 'facundo', 'gonzalo', 'manuel', 'joaquin'];
        const femaleNames = ['anita', 'ana', 'maria', 'laura', 'sofia', 'florencia', 'camila', 'lucia', 'valentina', 'martina', 'federica', 'kamila', 'kami', 'micaela', 'mica', 'sol', 'milagros', 'rocio', 'agustina', 'carolina', 'paula', 'daniela', 'victoria', 'jazmin'];
        
        if (maleNames.includes(firstWord)) return 'masculino';
        if (femaleNames.includes(firstWord)) return 'femenino';
        
        if (firstWord.endsWith('a')) {
            if (firstWord === 'luca' || firstWord === 'bautista') return 'masculino';
            return 'femenino';
        }
        if (firstWord.endsWith('o') || firstWord.endsWith('r') || firstWord.endsWith('l') || firstWord.endsWith('n')) {
            if (firstWord === 'sol') return 'femenino';
            return 'masculino';
        }
        return null;
    }

    function triggerGenderDetection(name) {
        const guessed = guessGender(name);
        if (guessed) {
            influencerGenderSelect.value = guessed;
            influencerGenderSelect.dispatchEvent(new Event('change', { bubbles: true }));
        }
    }

    influencerFullnameInput.addEventListener('input', () => {
        triggerGenderDetection(influencerFullnameInput.value);
    });

    let activeDropzone = null;

    // Helper to configure file dropzones
    function setupDropzone(dropzoneId) {
        const dropzone = document.getElementById(dropzoneId);
        if (!dropzone) return;
        
        const fileInput = dropzone.querySelector('.file-input');
        const content = dropzone.querySelector('.dropzone-content');
        const previewContainer = dropzone.querySelector('.preview-container');
        const previewImg = dropzone.querySelector('.img-preview');
        const btnRemove = dropzone.querySelector('.btn-remove-file');

        // Drag events
        ['dragenter', 'dragover'].forEach(eventName => {
            dropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.add('dragover');
            }, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.remove('dragover');
            }, false);
        });

        // Hover & Focus events for Ctrl+V paste target tracking
        dropzone.addEventListener('mouseenter', () => {
            activeDropzone = dropzone;
            dropzone.classList.add('dragover'); // Glow purple/blue on hover
        });

        dropzone.addEventListener('mouseleave', () => {
            if (activeDropzone === dropzone) {
                activeDropzone = null;
            }
            dropzone.classList.remove('dragover');
        });

        dropzone.addEventListener('focus', () => {
            activeDropzone = dropzone;
            dropzone.classList.add('dragover');
        });

        dropzone.addEventListener('blur', () => {
            if (activeDropzone === dropzone) {
                activeDropzone = null;
            }
            dropzone.classList.remove('dragover');
        });

        // Handle file select
        fileInput.addEventListener('change', () => {
            handleFile(fileInput.files[0]);
        });

        function handleFile(file) {
            if (file && file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    previewImg.src = e.target.result;
                    content.classList.add('hidden');
                    previewContainer.classList.remove('hidden');
                };
                reader.readAsDataURL(file);
            }
        }

        // Handle remove
        btnRemove.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            fileInput.value = '';
            previewImg.src = '';
            content.classList.remove('hidden');
            previewContainer.classList.add('hidden');
        });
    }

    // Setup initial dropzones
    setupDropzone('dropzoneProfile');
    setupDropzone('dropzoneFacebook');

    // Add Promotion Card
    btnAddPromotion.addEventListener('click', () => {
        const id = promoCount++;
        
        const promoCard = document.createElement('div');
        promoCard.className = 'promo-card-item';
        promoCard.id = `promoCard_${id}`;
        
        promoCard.innerHTML = `
            <div class="promo-card-header">
                <div class="promo-title">
                    <i class="fa-solid fa-bullhorn"></i> Promoción #${id + 1}
                </div>
                <button type="button" class="btn-delete-promo" data-id="${id}">
                    <i class="fa-solid fa-trash-can"></i> Eliminar
                </button>
            </div>
            
            <div class="promo-card-body">
                <!-- Promotion metadata -->
                <div class="grid-2">
                    <div class="form-group">
                        <label>Tipo de publicación</label>
                        <select name="promo_${id}_type" class="promo-type" data-id="${id}" required>
                            <option value="story">Historia de Instagram (Story)</option>
                            <option value="post">Publicación de Instagram (Post)</option>
                            <option value="fb_story">Historia de Facebook</option>
                            <option value="bio">Enlace en Biografía (Bio Link)</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Fecha de la promoción</label>
                        <input type="text" name="promo_${id}_date" required value="${formattedDate}" placeholder="ej. 10 de marzo de 2026">
                    </div>
                </div>

                <div class="form-group">
                    <label>URL de la publicación / historia (enlace completo)</label>
                    <input type="url" name="promo_${id}_url" required placeholder="https://www.instagram.com/stories/...">
                </div>

                <div class="form-group">
                    <label>Texto del enlace en la historia (ej. "CLICK ACÁ", "TE ANIMAS?")</label>
                    <input type="text" name="promo_${id}_sticker_text" placeholder="ej. CLICK ACÁ">
                </div>

                <!-- Main Promo Image -->
                <div class="form-group">
                    <label>Captura de la historia / publicación</label>
                    <div class="file-dropzone" id="dropzone_promo_${id}_img" tabindex="0">
                        <input type="file" name="promo_${id}_img" accept="image/*" required class="file-input">
                        <div class="dropzone-content">
                            <i class="fa-regular fa-image drop-icon"></i>
                            <p>Arrastra, haz clic para buscar, o coloca el cursor encima y presiona Ctrl+V para pegar captura de la publicación</p>
                        </div>
                        <div class="preview-container hidden">
                            <img src="" alt="Vista previa" class="img-preview">
                            <button type="button" class="btn-remove-file"><i class="fa-solid fa-trash"></i></button>
                        </div>
                    </div>
                </div>

                <!-- Access flow selection -->
                <div class="form-group">
                    <label>Tipo de acceso al casino</label>
                    <select name="promo_${id}_access_type" class="promo-access-type" data-id="${id}" required>
                        <option value="direct">Enlace Directo (Redirección a registro de casino)</option>
                        <option value="cajero">Cajero / Intermediario (WhatsApp, Linktree, atom.bio)</option>
                    </select>
                </div>

                <!-- DYNAMIC FLOWS -->
                <!-- FLOW A: ENLACE DIRECTO -->
                <div id="flowDirect_${id}" class="dynamic-flow-section">
                    <div class="form-group">
                        <label>Nombre de la plataforma de juego (Casino)</label>
                        <input type="text" name="promo_${id}_casino_name" required placeholder="ej. Lucky77" class="req-direct">
                    </div>

                    <div class="form-group">
                        <label>URL de redirección real del casino (destino)</label>
                        <input type="url" name="promo_${id}_redirection_url" required placeholder="https://plata10.bet/..." class="req-direct">
                    </div>

                    <div class="grid-2">
                        <div class="form-group">
                            <label>Modalidad de registro del sitio</label>
                            <select name="promo_${id}_reg_method" class="promo-reg-method" data-id="${id}" required>
                                <option value="one_click">Un Clic (País/Moneda precargados, auto-genera credenciales)</option>
                                <option value="phone">Por Teléfono Celular y Contraseña</option>
                                <option value="email">Por Email / Nombre de Usuario y Contraseña (ej. Roobet)</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Código promocional / referencial (opcional)</label>
                            <input type="text" name="promo_${id}_promo_code" placeholder="ej. EMMAVICH">
                        </div>
                    </div>

                    <!-- Direct Registration Credentials -->
                    <div class="credentials-card-sub">
                        <div class="card-sub-header">Datos de la cuenta creada para la prueba</div>
                        <div class="grid-2">
                            <div class="form-group">
                                <label>Usuario / Teléfono / Email utilizado</label>
                                <input type="text" name="promo_${id}_username" required placeholder="ej. +54 1122443322" class="req-direct">
                            </div>
                            <div class="form-group">
                                <label>Contraseña creada</label>
                                <input type="text" name="promo_${id}_password" required placeholder="ej. Titoed19" class="req-direct">
                            </div>
                        </div>
                        <div id="emailFieldDirect_${id}" class="form-group hidden">
                            <label>Correo electrónico (si aplica)</label>
                            <input type="text" name="promo_${id}_email" placeholder="ej. anita010599@gmail.com">
                        </div>
                    </div>

                    <!-- Direct Link Upload Captures -->
                    <div class="grid-2">
                        <div class="form-group">
                            <label>Captura del formulario de registro</label>
                            <div class="file-dropzone" id="dropzone_promo_${id}_reg_img" tabindex="0">
                                <input type="file" name="promo_${id}_reg_img" accept="image/*" required class="file-input req-direct-file">
                                <div class="dropzone-content">
                                    <i class="fa-regular fa-image drop-icon"></i>
                                    <p>Arrastra, haz clic para buscar, o coloca el cursor encima y presiona Ctrl+V para pegar captura de registro</p>
                                </div>
                                <div class="preview-container hidden">
                                    <img src="" alt="Vista previa" class="img-preview">
                                    <button type="button" class="btn-remove-file"><i class="fa-solid fa-trash"></i></button>
                                </div>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Captura del ingreso efectivo (Home/Perfil juego)</label>
                            <div class="file-dropzone" id="dropzone_promo_${id}_login_img" tabindex="0">
                                <input type="file" name="promo_${id}_login_img" accept="image/*" required class="file-input req-direct-file">
                                <div class="dropzone-content">
                                    <i class="fa-regular fa-image drop-icon"></i>
                                    <p>Arrastra, haz clic para buscar, o coloca el cursor encima y presiona Ctrl+V para pegar captura de ingreso</p>
                                </div>
                                <div class="preview-container hidden">
                                    <img src="" alt="Vista previa" class="img-preview">
                                    <button type="button" class="btn-remove-file"><i class="fa-solid fa-trash"></i></button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- FLOW B: CAJERO / INTERMEDIARIO -->
                <div id="flowCajero_${id}" class="dynamic-flow-section hidden">
                    <div class="grid-2">
                        <div class="form-group">
                            <label>Tipo de enlace intermediario</label>
                            <select name="promo_${id}_cajero_link_type" required class="req-cajero">
                                <option value="whatsapp">Enlace directo a WhatsApp (api.whatsapp.com)</option>
                                <option value="atom_bio">Página bio intermedia "atom.bio"</option>
                                <option value="linktree">Página bio intermedia "Linktree"</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Enlace del intermediario (URL completa)</label>
                            <input type="url" name="promo_${id}_cajero_url" required placeholder="https://api.whatsapp.com/send?phone=..." class="req-cajero">
                        </div>
                    </div>

                    <div class="grid-2">
                        <div class="form-group">
                            <label>Número de WhatsApp del Cajero (ej. +54 9 3815 84-2128)</label>
                            <input type="text" name="promo_${id}_cajero_phone" required placeholder="ej. +54 9 11 2622-1604" class="req-cajero">
                        </div>
                        <div class="form-group">
                            <label>Nombre del Cajero/Grupo (ej. "Tricomi" o "Uruguay Ganamos")</label>
                            <input type="text" name="promo_${id}_cajero_name" placeholder="ej. Tricomi">
                        </div>
                    </div>

                    <div class="form-group">
                        <label>Mensaje predeterminado de WhatsApp (ej. "Hola vengo por mi bonificación")</label>
                        <input type="text" name="promo_${id}_cajero_message" placeholder="ej. Holaa vengo por mi 50% de BONIFICACIÓN">
                    </div>

                    <div class="form-group">
                        <label>Estado de la interacción con el Cajero</label>
                        <select name="promo_${id}_cajero_status" class="promo-cajero-status" data-id="${id}" required class="req-cajero">
                            <option value="created">El operador creó la cuenta y asignó credenciales</option>
                            <option value="prepago_required">Exigió transferencia previa para crear la cuenta</option>
                        </select>
                    </div>

                    <!-- Sub-sección: Cajero Cuentas creadas -->
                    <div id="cajeroCreatedFields_${id}">
                        <div class="credentials-card-sub">
                            <div class="card-sub-header">Datos del Casino Proporcionados por el Cajero</div>
                            <div class="grid-2">
                                <div class="form-group">
                                    <label>Link del casino de juego</label>
                                    <input type="url" name="promo_${id}_casino_url" required placeholder="https://greenbet.uno/login" class="req-cajero-created">
                                </div>
                                <div class="form-group">
                                    <label>Nombre comercial del Casino (ej. GREEN BET)</label>
                                    <input type="text" name="promo_${id}_casino_name_cajero" required placeholder="ej. GREEN BET" class="req-cajero-created">
                                </div>
                            </div>
                            <div class="grid-3">
                                <div class="form-group">
                                    <label>Usuario asignado</label>
                                    <input type="text" name="promo_${id}_username_cajero" required placeholder="ej. tomasmun02" class="req-cajero-created">
                                </div>
                                <div class="form-group">
                                    <label>Contraseña asignada</label>
                                    <input type="text" name="promo_${id}_password_cajero" required placeholder="ej. hola123" class="req-cajero-created">
                                </div>
                                <div class="form-group">
                                    <label>Nueva contraseña (opcional)</label>
                                    <input type="text" name="promo_${id}_new_password" placeholder="ej. titoed19">
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Sub-sección: Cajero Prepago Exigido -->
                    <div id="cajeroPrepagoFields_${id}" class="hidden">
                        <div class="credentials-card-sub">
                            <div class="card-sub-header">Explicación del Cajero</div>
                            <div class="grid-2">
                                <div class="form-group">
                                    <label>Link del casino de juego</label>
                                    <input type="url" name="promo_${id}_casino_url_prepago" placeholder="https://superpro.cc">
                                </div>
                                <div class="form-group">
                                    <label>Mensaje del Cajero exigiendo depósito (literal)</label>
                                    <input type="text" name="promo_${id}_prepayment_msg" placeholder="ej. Te paso cbu me envías y te creamos la cuenta">
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Datos Financieros (CVU) brindados para depositar -->
                    <div class="credentials-card-sub">
                        <div class="card-sub-header">Datos de Transferencia Brindados por el Cajero</div>
                        <div class="grid-2">
                            <div class="form-group">
                                <label>CBU, CVU o ALIAS</label>
                                <input type="text" name="promo_${id}_payment_cvu" placeholder="ej. 0000084000000104167193">
                            </div>
                            <div class="form-group">
                                <label>Nombre del Titular de la cuenta</label>
                                <input type="text" name="promo_${id}_payment_holder" placeholder="ej. Geraldine Betsabe Cerda Fernandez">
                            </div>
                        </div>
                        <div class="grid-2">
                            <div class="form-group">
                                <label>CUIT/CUIL del Titular (opcional)</label>
                                <input type="text" name="promo_${id}_payment_cuit" placeholder="ej. 27-36777174-2">
                            </div>
                            <div class="form-group">
                                <label>Billetera Virtual / Banco (ej. Lemon, Mercado Pago, Galicia)</label>
                                <input type="text" name="promo_${id}_payment_bank" placeholder="ej. Lemon">
                            </div>
                        </div>
                    </div>

                    <!-- Cajero Upload Captures -->
                    <div class="form-group">
                        <label>Captura del chat de WhatsApp</label>
                        <div class="file-dropzone" id="dropzone_promo_${id}_chat_img" tabindex="0">
                            <input type="file" name="promo_${id}_chat_img" accept="image/*" required class="file-input req-cajero-file">
                            <div class="dropzone-content">
                                <i class="fa-regular fa-image drop-icon"></i>
                                <p>Arrastra, haz clic para buscar, o coloca el cursor encima y presiona Ctrl+V para pegar chat de WhatsApp</p>
                            </div>
                            <div class="preview-container hidden">
                                <img src="" alt="Vista previa" class="img-preview">
                                <button type="button" class="btn-remove-file"><i class="fa-solid fa-trash"></i></button>
                            </div>
                        </div>
                    </div>

                    <div class="grid-2" id="cajeroRegImgGroup_${id}">
                        <div class="form-group">
                            <label>Captura del formulario de registro / login del casino</label>
                            <div class="file-dropzone" id="dropzone_promo_${id}_reg_img_cajero" tabindex="0">
                                <input type="file" name="promo_${id}_reg_img_cajero" accept="image/*" class="file-input">
                                <div class="dropzone-content">
                                    <i class="fa-regular fa-image drop-icon"></i>
                                    <p>Arrastra, haz clic para buscar, o coloca el cursor encima y presiona Ctrl+V para pegar captura de registro/login</p>
                                </div>
                                <div class="preview-container hidden">
                                    <img src="" alt="Vista previa" class="img-preview">
                                    <button type="button" class="btn-remove-file"><i class="fa-solid fa-trash"></i></button>
                                </div>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Captura del ingreso efectivo (Home/Perfil casino)</label>
                            <div class="file-dropzone" id="dropzone_promo_${id}_login_img_cajero" tabindex="0">
                                <input type="file" name="promo_${id}_login_img_cajero" accept="image/*" class="file-input">
                                <div class="dropzone-content">
                                    <i class="fa-regular fa-image drop-icon"></i>
                                    <p>Arrastra, haz clic para buscar, o coloca el cursor encima y presiona Ctrl+V para pegar captura de ingreso</p>
                                </div>
                                <div class="preview-container hidden">
                                    <img src="" alt="Vista previa" class="img-preview">
                                    <button type="button" class="btn-remove-file"><i class="fa-solid fa-trash"></i></button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Extras section -->
                <div class="extras-section-container" style="margin-top: 1.5rem; padding-top: 1.5rem; border-top: 1px dashed var(--card-border);">
                    <label style="display: block; font-size: 0.85rem; font-weight: 600; color: var(--secondary); margin-bottom: 0.75rem;">
                        <i class="fa-solid fa-images"></i> Capturas adicionales (opcional - ej. chats extensos, múltiples páginas de casino)
                    </label>
                    <div class="extras-list" id="extrasList_${id}" style="display: flex; flex-direction: column; gap: 1rem; margin-bottom: 1rem;"></div>
                    <button type="button" class="btn-add-extra" data-promo-id="${id}" style="width: 100%; padding: 0.6rem 1rem; background: rgba(147, 51, 234, 0.1); border: 1px dashed var(--primary); color: var(--primary-hover); border-radius: 6px; font-size: 0.8rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.5rem; transition: background 0.2s;">
                        <i class="fa-solid fa-plus"></i> Agregar captura adicional
                    </button>
                </div>
            </div>
        `;
        
        promotionsList.appendChild(promoCard);
        
        // Setup dynamic extras section click listener
        const btnAddExtra = promoCard.querySelector(`.btn-add-extra`);
        const extrasList = promoCard.querySelector(`#extrasList_${id}`);
        let extraCount = 0;
        
        btnAddExtra.addEventListener('click', () => {
            const extraId = extraCount++;
            const extraCard = document.createElement('div');
            extraCard.className = 'extra-screenshot-item';
            extraCard.id = `extraItem_${id}_${extraId}`;
            extraCard.style.background = 'rgba(255, 255, 255, 0.02)';
            extraCard.style.border = '1px solid var(--card-border)';
            extraCard.style.borderRadius = '8px';
            extraCard.style.padding = '1rem';
            extraCard.style.marginTop = '0.5rem';
            
            extraCard.innerHTML = `
                <div class="extra-item-header" style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 0.75rem;">
                    <input type="text" class="extra-label" placeholder="Descripción de la captura (ej. Chat de WhatsApp 2 o Registro Casino)" value="Captura adicional" required style="flex: 1; background: rgba(30, 41, 59, 0.8) !important; border: 1px solid #334155 !important; color: #f8fafc !important; padding: 0.5rem 0.75rem !important; border-radius: 6px !important; font-size: 0.85rem !important; outline: none;">
                    <button type="button" class="btn-delete-extra" data-promo-id="${id}" data-extra-id="${extraId}" style="background: transparent; border: none; color: var(--text-muted); cursor: pointer; font-size: 1rem; transition: color 0.2s;">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
                <div class="file-dropzone" id="dropzone_promo_${id}_extra_${extraId}" tabindex="0">
                    <input type="file" name="promo_${id}_extra_${extraId}_img" accept="image/*" required class="file-input">
                    <div class="dropzone-content">
                        <i class="fa-regular fa-image drop-icon"></i>
                        <p>Arrastra, haz clic, o coloca el cursor encima y presiona Ctrl+V para pegar captura adicional</p>
                    </div>
                    <div class="preview-container hidden">
                        <img src="" alt="Vista previa" class="img-preview">
                        <button type="button" class="btn-remove-file"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </div>
            `;
            extrasList.appendChild(extraCard);
            setupDropzone(`dropzone_promo_${id}_extra_${extraId}`);
            
            const btnDeleteExtra = extraCard.querySelector('.btn-delete-extra');
            btnDeleteExtra.addEventListener('click', () => {
                extraCard.remove();
            });
        });
        
        // Setup dropzones for this new card
        setupDropzone(`dropzone_promo_${id}_img`);
        setupDropzone(`dropzone_promo_${id}_reg_img`);
        setupDropzone(`dropzone_promo_${id}_login_img`);
        setupDropzone(`dropzone_promo_${id}_chat_img`);
        setupDropzone(`dropzone_promo_${id}_reg_img_cajero`);
        setupDropzone(`dropzone_promo_${id}_login_img_cajero`);

        // Add change listeners inside card
        const accessSelect = promoCard.querySelector('.promo-access-type');
        const flowDirect = promoCard.querySelector(`#flowDirect_${id}`);
        const flowCajero = promoCard.querySelector(`#flowCajero_${id}`);

        accessSelect.addEventListener('change', () => {
            const flow = accessSelect.value;
            if (flow === 'direct') {
                flowDirect.classList.remove('hidden');
                flowCajero.classList.add('hidden');
                toggleRequiredFields(promoCard, 'direct');
            } else {
                flowDirect.classList.add('hidden');
                flowCajero.classList.remove('hidden');
                toggleRequiredFields(promoCard, 'cajero');
            }
        });

        const regMethodSelect = promoCard.querySelector('.promo-reg-method');
        const emailFieldDirect = promoCard.querySelector(`#emailFieldDirect_${id}`);
        
        regMethodSelect.addEventListener('change', () => {
            if (regMethodSelect.value === 'email') {
                emailFieldDirect.classList.remove('hidden');
                emailFieldDirect.querySelector('input').required = true;
            } else {
                emailFieldDirect.classList.add('hidden');
                emailFieldDirect.querySelector('input').required = false;
            }
        });

        const cajeroStatusSelect = promoCard.querySelector('.promo-cajero-status');
        const cajeroCreatedFields = promoCard.querySelector(`#cajeroCreatedFields_${id}`);
        const cajeroPrepagoFields = promoCard.querySelector(`#cajeroPrepagoFields_${id}`);
        const cajeroRegImgGroup = promoCard.querySelector(`#cajeroRegImgGroup_${id}`);

        cajeroStatusSelect.addEventListener('change', () => {
            const status = cajeroStatusSelect.value;
            if (status === 'created') {
                cajeroCreatedFields.classList.remove('hidden');
                cajeroPrepagoFields.classList.add('hidden');
                cajeroRegImgGroup.classList.remove('hidden');
                toggleCajeroStatusRequired(promoCard, 'created');
            } else {
                cajeroCreatedFields.classList.add('hidden');
                cajeroPrepagoFields.classList.remove('hidden');
                cajeroRegImgGroup.classList.add('hidden');
                toggleCajeroStatusRequired(promoCard, 'prepago');
            }
        });

        // Initialize required rules
        toggleRequiredFields(promoCard, 'direct');
    });

    // Delete Promotion Card
    promotionsList.addEventListener('click', (e) => {
        const btnDelete = e.target.closest('.btn-delete-promo');
        if (btnDelete) {
            const id = btnDelete.getAttribute('data-id');
            const card = document.getElementById(`promoCard_${id}`);
            if (card) {
                card.remove();
                
                // Reindex headers just for correct order visualization
                const promoCards = promotionsList.querySelectorAll('.promo-card-item');
                promoCards.forEach((c, index) => {
                    const title = c.querySelector('.promo-title');
                    title.innerHTML = `<i class="fa-solid fa-bullhorn"></i> Promoción #${index + 1}`;
                });
            }
        }
    });

    // Helper to toggle required flags based on chosen access flow
    function toggleRequiredFields(card, flow) {
        const directInputs = card.querySelectorAll('.req-direct');
        const directFiles = card.querySelectorAll('.req-direct-file');
        const cajeroInputs = card.querySelectorAll('.req-cajero');
        const cajeroFiles = card.querySelectorAll('.req-cajero-file');
        
        if (flow === 'direct') {
            directInputs.forEach(i => i.required = true);
            directFiles.forEach(i => i.required = true);
            cajeroInputs.forEach(i => i.required = false);
            cajeroFiles.forEach(i => i.required = false);
            
            // Also trigger sub status rules for direct email
            const regMethod = card.querySelector('.promo-reg-method').value;
            const emailInput = card.querySelector('.credentials-card-sub input[name*="_email"]');
            if (emailInput) emailInput.required = (regMethod === 'email');
            
            // Clear cajero created inputs validation
            card.querySelectorAll('.req-cajero-created').forEach(i => i.required = false);
        } else {
            directInputs.forEach(i => i.required = false);
            directFiles.forEach(i => i.required = false);
            cajeroInputs.forEach(i => i.required = true);
            cajeroFiles.forEach(i => i.required = true);
            
            // Trigger sub status rules for cajero
            const cajeroStatus = card.querySelector('.promo-cajero-status').value;
            toggleCajeroStatusRequired(card, cajeroStatus === 'created' ? 'created' : 'prepago');
        }
    }

    function toggleCajeroStatusRequired(card, status) {
        const createdInputs = card.querySelectorAll('.req-cajero-created');
        const prepagoInputs = card.querySelectorAll('.credentials-card-sub input[name*="_prepayment_msg"]');
        
        if (status === 'created') {
            createdInputs.forEach(i => i.required = true);
            prepagoInputs.forEach(i => i.required = false);
        } else {
            createdInputs.forEach(i => i.required = false);
            prepagoInputs.forEach(i => i.required = true);
        }
    }

    // Add first promotion card by default
    btnAddPromotion.click();

    // Handle Form Submission via AJAX (fetch)
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Show loading state
        btnSubmit.disabled = true;
        loadingIndicator.classList.remove('hidden');
        
        try {
            // Build the JSON payload for structural data
            const payload = {
                origin_type: originType.value,
                fecha_deteccion: document.getElementById('fechaDeteccion').value,
                influencer_fullname: document.getElementById('influencerFullname').value,
                influencer_handle: document.getElementById('influencerHandle').value,
                influencer_profile_url: document.getElementById('influencerProfileUrl').value,
                influencer_gender: document.getElementById('influencerGender').value,
                influencer_followers: document.getElementById('influencerFollowers').value,
                influencer_status: document.getElementById('influencerStatus').value
            };
            
            if (payload.origin_type === 'expediente') {
                payload.expediente_code = document.getElementById('expedienteCode').value;
            } else if (payload.origin_type === 'fiscalia') {
                payload.nota_code = document.getElementById('notaCode').value;
                payload.fiscalia_case = document.getElementById('fiscaliaCase').value;
                payload.fecha_relevamiento = document.getElementById('fechaRelevamiento').value;
                payload.has_fiscalia_extra_intro = hasFiscaliaExtraIntro.checked;
                
                if (payload.has_fiscalia_extra_intro) {
                    payload.facebook_profile_name = document.getElementById('facebookProfileName').value;
                    payload.facebook_profile_url = document.getElementById('facebookProfileUrl').value;
                }
            }
            
            // Loop through promotion cards and add them to payload
            payload.promotions = [];
            
            // Gather files
            const formData = new FormData();
            
            // Append general files
            const profileFile = document.getElementById('profileImg').files[0];
            if (profileFile) {
                formData.append('profile_img', profileFile);
            }
            
            if (payload.has_fiscalia_extra_intro) {
                const fbProfileFile = document.getElementById('facebookProfileImg').files[0];
                if (fbProfileFile) {
                    formData.append('facebook_profile_img', fbProfileFile);
                }
            }

            const promoCards = promotionsList.querySelectorAll('.promo-card-item');
            
            promoCards.forEach((card, index) => {
                const idAttr = card.id.split('_')[1]; // get actual card id
                
                const promo = {
                    promo_type: card.querySelector(`select[name="promo_${idAttr}_type"]`).value,
                    promo_date: card.querySelector(`input[name="promo_${idAttr}_date"]`).value,
                    promo_url: card.querySelector(`input[name="promo_${idAttr}_url"]`).value,
                    access_type: card.querySelector(`select[name="promo_${idAttr}_access_type"]`).value
                };
                
                // Append main promo image
                const mainImgInput = card.querySelector(`input[name="promo_${idAttr}_img"]`);
                if (mainImgInput && mainImgInput.files[0]) {
                    formData.append(`promo_${index}_img`, mainImgInput.files[0]);
                }
                
                // Extract sticker_text globally for this promotion
                const stickerInput = card.querySelector(`input[name="promo_${idAttr}_sticker_text"]`);
                promo.sticker_text = stickerInput ? stickerInput.value : '';
                
                if (promo.access_type === 'direct') {
                    promo.casino_name = card.querySelector(`input[name="promo_${idAttr}_casino_name"]`).value;
                    promo.redirection_url = card.querySelector(`input[name="promo_${idAttr}_redirection_url"]`).value;
                    promo.reg_method = card.querySelector(`select[name="promo_${idAttr}_reg_method"]`).value;
                    promo.promo_code = card.querySelector(`input[name="promo_${idAttr}_promo_code"]`).value;
                    promo.username = card.querySelector(`input[name="promo_${idAttr}_username"]`).value;
                    promo.password = card.querySelector(`input[name="promo_${idAttr}_password"]`).value;
                    
                    if (promo.reg_method === 'email') {
                        promo.email = card.querySelector(`input[name="promo_${idAttr}_email"]`).value;
                    }
                    
                    // Append registration file
                    const regImgInput = card.querySelector(`input[name="promo_${idAttr}_reg_img"]`);
                    if (regImgInput && regImgInput.files[0]) {
                        formData.append(`promo_${index}_reg_img`, regImgInput.files[0]);
                    }
                    
                    // Append login file
                    const loginImgInput = card.querySelector(`input[name="promo_${idAttr}_login_img"]`);
                    if (loginImgInput && loginImgInput.files[0]) {
                        formData.append(`promo_${index}_login_img`, loginImgInput.files[0]);
                    }
                    
                } else if (promo.access_type === 'cajero') {
                    promo.cajero_link_type = card.querySelector(`select[name="promo_${idAttr}_cajero_link_type"]`).value;
                    promo.cajero_url = card.querySelector(`input[name="promo_${idAttr}_cajero_url"]`).value;
                    promo.cajero_phone = card.querySelector(`input[name="promo_${idAttr}_cajero_phone"]`).value;
                    promo.cajero_name = card.querySelector(`input[name="promo_${idAttr}_cajero_name"]`).value;
                    promo.cajero_message = card.querySelector(`input[name="promo_${idAttr}_cajero_message"]`).value;
                    promo.cajero_status = card.querySelector(`select[name="promo_${idAttr}_cajero_status"]`).value;
                    
                    if (promo.cajero_status === 'created') {
                        promo.casino_url = card.querySelector(`input[name="promo_${idAttr}_casino_url"]`).value;
                        promo.casino_name = card.querySelector(`input[name="promo_${idAttr}_casino_name_cajero"]`).value;
                        promo.username = card.querySelector(`input[name="promo_${idAttr}_username_cajero"]`).value;
                        promo.password = card.querySelector(`input[name="promo_${idAttr}_password_cajero"]`).value;
                        promo.new_password = card.querySelector(`input[name="promo_${idAttr}_new_password"]`).value;
                        
                        // Append registration file
                        const regCajeroImgInput = card.querySelector(`input[name="promo_${idAttr}_reg_img_cajero"]`);
                        if (regCajeroImgInput && regCajeroImgInput.files[0]) {
                            formData.append(`promo_${index}_reg_img`, regCajeroImgInput.files[0]);
                        }
                        
                        // Append login/home file for Cajero
                        const loginCajeroImgInput = card.querySelector(`input[name="promo_${idAttr}_login_img_cajero"]`);
                        if (loginCajeroImgInput && loginCajeroImgInput.files[0]) {
                            formData.append(`promo_${index}_login_img`, loginCajeroImgInput.files[0]);
                        }
                    } else {
                        promo.casino_url = card.querySelector(`input[name="promo_${idAttr}_casino_url_prepago"]`).value;
                        promo.prepayment_msg = card.querySelector(`input[name="promo_${idAttr}_prepayment_msg"]`).value;
                    }
                    
                    promo.payment_cvu = card.querySelector(`input[name="promo_${idAttr}_payment_cvu"]`).value;
                    promo.payment_holder = card.querySelector(`input[name="promo_${idAttr}_payment_holder"]`).value;
                    promo.payment_cuit = card.querySelector(`input[name="promo_${idAttr}_payment_cuit"]`).value;
                    promo.payment_bank = card.querySelector(`input[name="promo_${idAttr}_payment_bank"]`).value;
                    
                    // Append chat file
                    const chatImgInput = card.querySelector(`input[name="promo_${idAttr}_chat_img"]`);
                    if (chatImgInput && chatImgInput.files[0]) {
                        formData.append(`promo_${index}_chat_img`, chatImgInput.files[0]);
                    }
                }
                
                // Serialize extra screenshots
                promo.extras = [];
                const extraItems = card.querySelectorAll('.extra-screenshot-item');
                extraItems.forEach((extraItem) => {
                    const labelInput = extraItem.querySelector('.extra-label');
                    const fileInput = extraItem.querySelector('.file-input');
                    const labelVal = labelInput ? labelInput.value : 'Captura adicional';
                    
                    if (fileInput && fileInput.files[0]) {
                        const fileKeyName = fileInput.getAttribute('name');
                        // e.g. fileKeyName is promo_X_extra_Y_img
                        // We map the file with its original field name in FormData
                        formData.append(fileKeyName, fileInput.files[0]);
                        
                        promo.extras.push({
                            label: labelVal,
                            file_key: fileKeyName
                        });
                    }
                });
                
                payload.promotions.push(promo);
            });
            
            // Append structural JSON payload as string
            formData.append('data', JSON.stringify(payload));
            
            // Send FormData request to Flask
            const response = await fetch('/generate', {
                method: 'POST',
                body: formData
            });
            
            if (response.ok) {
                // Get filename from Content-Disposition header if possible
                let filename = `PROMOCION JUEGO ONLINE NO AUTORIZADO - ${payload.influencer_fullname}.docx`;
                const disposition = response.headers.get('content-disposition');
                if (disposition && disposition.indexOf('attachment') !== -1) {
                    const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
                    const matches = filenameRegex.exec(disposition);
                    if (matches != null && matches[1]) { 
                        filename = matches[1].replace(/['"]/g, '');
                    }
                }
                
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = url;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                a.remove();
            } else {
                const errData = await response.json();
                alert(`Error: ${errData.error || 'No se pudo generar el informe.'}`);
            }
            
        } catch (error) {
            console.error('Submission error:', error);
            alert('Ocurrió un error inesperado al generar el informe.');
        } finally {
            // Restore button state
            btnSubmit.disabled = false;
            loadingIndicator.classList.add('hidden');
        }
    });

    // Global Paste Listener for dragover hover tracking
    document.addEventListener('paste', (e) => {
        if (!activeDropzone) return;
        
        const fileInput = activeDropzone.querySelector('.file-input');
        const content = activeDropzone.querySelector('.dropzone-content');
        const previewContainer = activeDropzone.querySelector('.preview-container');
        const previewImg = activeDropzone.querySelector('.img-preview');

        const clipboardData = e.clipboardData || window.clipboardData;
        if (!clipboardData) return;
        
        const items = clipboardData.items;
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            if (item.kind === 'file' && item.type.startsWith('image/')) {
                const blob = item.getAsFile();
                
                // Assign to HTML file input
                const dataTransfer = new DataTransfer();
                dataTransfer.items.add(blob);
                fileInput.files = dataTransfer.files;
                
                // Display preview
                const reader = new FileReader();
                reader.onload = (event) => {
                    previewImg.src = event.target.result;
                    content.classList.add('hidden');
                    previewContainer.classList.remove('hidden');
                };
                reader.readAsDataURL(blob);
                
                // Trigger change event to propagate rules
                const changeEvent = new Event('change', { bubbles: true });
                fileInput.dispatchEvent(changeEvent);
                
                e.preventDefault();
                break;
            }
        }
    });

    // ==========================================
    // CHROME EXTENSION CAPTURE INBOX INTEGRATION
    // ==========================================
    const btnToggleInbox = document.getElementById('btnToggleInbox');
    const btnCloseInbox = document.getElementById('btnCloseInbox');
    const inboxPanel = document.getElementById('inboxPanel');
    const inboxList = document.getElementById('inboxList');
    const inboxCounter = document.getElementById('inboxCounter');
    const btnClearInbox = document.getElementById('btnClearInbox');
    
    let knownInboxItems = new Set();
    
    // Convert base64 data URI to File object
    function dataURLtoFile(dataurl, filename) {
        const arr = dataurl.split(',');
        const mime = arr[0].match(/:(.*?);/)[1];
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
        }
        return new File([u8arr], filename, { type: mime });
    }
    
    // Toggle Inbox Panel
    btnToggleInbox.addEventListener('click', () => {
        inboxPanel.classList.toggle('collapsed');
    });
    
    btnCloseInbox.addEventListener('click', () => {
        inboxPanel.classList.add('collapsed');
    });
    
    // Fetch queue list and render
    async function pollInbox() {
        try {
            const response = await fetch('/api/queue/list');
            if (!response.ok) return;
            const items = await response.json();
            
            // Update counter badge
            if (items.length > 0) {
                inboxCounter.textContent = items.length;
                inboxCounter.classList.remove('hidden');
                
                // Animate floating button if new items arrived
                let hasNew = false;
                items.forEach(item => {
                    if (!knownInboxItems.has(item.id)) {
                        hasNew = true;
                        knownInboxItems.add(item.id);
                    }
                });
                
                if (hasNew) {
                    btnToggleInbox.classList.add('pulse-glow');
                    setTimeout(() => btnToggleInbox.classList.remove('pulse-glow'), 1800);
                }
            } else {
                inboxCounter.classList.add('hidden');
            }
            
            // Render items
            if (items.length === 0) {
                inboxList.innerHTML = `
                    <div class="inbox-empty">
                        <i class="fa-solid fa-cloud-arrow-down"></i>
                        <p>Esperando capturas...</p>
                        <span>Usa la extensión de Chrome para enviar perfiles e historias aquí.</span>
                    </div>
                `;
            } else {
                const currentPromos = document.querySelectorAll('.promo-card-item');
                inboxList.innerHTML = items.map(item => {
                    const badgeText = item.type === 'profile' ? 'Perfil' : 
                                      item.type === 'story' ? 'Historia' :
                                      item.type === 'post' ? 'Post' :
                                      item.type === 'bio' ? 'Enlace Bio' :
                                      item.type === 'reg_img' ? 'Registro' :
                                      item.type === 'login_img' ? 'Ingreso/Home' :
                                      item.type === 'chat_img' ? 'WhatsApp' : 'Ingreso Cajero';
                                      
                    const iconClass = item.type === 'profile' ? 'fa-user' : 
                                      item.type === 'story' ? 'fa-bullhorn' :
                                      item.type === 'post' ? 'fa-bullhorn' :
                                      item.type === 'bio' ? 'fa-link' :
                                      item.type === 'reg_img' ? 'fa-id-card' :
                                      item.type === 'login_img' ? 'fa-gamepad' :
                                      item.type === 'chat_img' ? 'fa-comments' : 'fa-key';
                    
                    let actionHtml = '';
                    if (item.type === 'profile') {
                        actionHtml = `<button type="button" class="btn-action btn-import-profile" data-id="${item.id}" title="Importar como Perfil"><i class="fa-solid fa-user-plus"></i> Importar</button>`;
                    } else if (item.type === 'story' || item.type === 'post' || item.type === 'bio') {
                        actionHtml = `<button type="button" class="btn-action btn-import-promo" data-id="${item.id}" title="Importar como Nueva Promoción"><i class="fa-solid fa-folder-plus"></i> Nueva Promo</button>`;
                    } else {
                        // Sub-captures: if multiple promos exist, render select option
                        let selectHtml = '';
                        if (currentPromos.length > 1) {
                            selectHtml = `
                                <select class="select-promo-dest" style="width: 100%; margin-bottom: 5px; font-size: 0.75rem; padding: 4px; background: rgba(30,41,59,0.8); color: #f8fafc; border: 1px solid #475569; border-radius: 4px;">
                                    ${Array.from(currentPromos).map((card, index) => {
                                        const cardIdAttr = card.id.split('_')[1];
                                        return `<option value="${cardIdAttr}">Promoción #${index + 1}</option>`;
                                    }).join('')}
                                </select>
                            `;
                        } else if (currentPromos.length === 1) {
                            const cardIdAttr = currentPromos[0].id.split('_')[1];
                            selectHtml = `<input type="hidden" class="select-promo-dest" value="${cardIdAttr}"><div style="font-size: 0.7rem; color: #94a3b8; margin-bottom: 4px; text-align: center;">Destino: Promoción #1</div>`;
                        } else {
                            selectHtml = `<div style="font-size: 0.7rem; color: #f43f5e; margin-bottom: 4px; text-align: center;">Se creará Promoción #1</div>`;
                        }
                        
                        actionHtml = `
                            <div style="display: flex; flex-direction: column; width: 100%; gap: 2px;">
                                ${selectHtml}
                                <button type="button" class="btn-action btn-import-promo" data-id="${item.id}" title="Importar en la Promoción seleccionada"><i class="fa-solid fa-file-import"></i> Importar</button>
                            </div>
                        `;
                    }
                    
                    return `
                        <div class="inbox-item" id="inboxItem_${item.id}">
                            <div class="inbox-item-thumb">
                                <img src="${item.screenshot}" alt="Captura">
                            </div>
                            <div class="inbox-item-info">
                                <span class="inbox-item-type type-${item.type}">
                                    <i class="fa-solid ${iconClass}"></i> ${badgeText}
                                </span>
                                <div class="inbox-item-handle">${item.handle || '@usuario'}</div>
                                <div class="inbox-item-meta">${item.fullname || 'Sin nombre'} ${item.followers ? '(' + item.followers + ' seg.)' : ''}</div>
                            </div>
                            <div class="inbox-item-actions">
                                ${actionHtml}
                                <button type="button" class="btn-discard-item" data-id="${item.id}" title="Descartar"><i class="fa-solid fa-trash-can"></i></button>
                            </div>
                        </div>
                    `;
                }).join('');
            }
        } catch (error) {
            console.error('Error polling inbox:', error);
        }
    }
    
    // Clear whole queue
    btnClearInbox.addEventListener('click', async () => {
        try {
            await fetch('/api/queue/clear', { method: 'POST' });
            knownInboxItems.clear();
            pollInbox();
        } catch (error) {
            console.error('Error clearing inbox:', error);
        }
    });
    
    // Claiming helper (fetches + deletes on server)
    async function claimItem(id) {
        try {
            const response = await fetch(`/api/queue/claim/${id}`, { method: 'POST' });
            if (response.ok) {
                return await response.json();
            }
        } catch (error) {
            console.error('Error claiming item:', error);
        }
        return null;
    }
    
    // Event delegation for inbox list click handlers
    inboxList.addEventListener('click', async (e) => {
        const btnProfile = e.target.closest('.btn-import-profile');
        const btnPromo = e.target.closest('.btn-import-promo');
        const btnDiscard = e.target.closest('.btn-discard-item');
        
        if (btnProfile) {
            const id = btnProfile.getAttribute('data-id');
            const item = await claimItem(id);
            if (item) {
                // Populate profile text inputs (only if empty to avoid overwriting typed legal name)
                const fullnameInput = document.getElementById('influencerFullname');
                if (!fullnameInput.value.trim() && item.fullname) {
                    fullnameInput.value = item.fullname;
                    triggerGenderDetection(item.fullname);
                }
                
                document.getElementById('influencerHandle').value = item.handle || '';
                document.getElementById('influencerProfileUrl').value = item.url || '';
                document.getElementById('influencerFollowers').value = item.followers || '';
                
                // Assign image to profile dropzone
                const dropzone = document.getElementById('dropzoneProfile');
                if (dropzone && item.screenshot) {
                    const fileInput = dropzone.querySelector('.file-input');
                    const file = dataURLtoFile(item.screenshot, 'profile.png');
                    const dataTransfer = new DataTransfer();
                    dataTransfer.items.add(file);
                    fileInput.files = dataTransfer.files;
                    fileInput.dispatchEvent(new Event('change', { bubbles: true }));
                }
                
                // Scroll to Section 2 and pulse it
                document.getElementById('cardInfluencer').scrollIntoView({ behavior: 'smooth' });
                pollInbox();
            }
        } else if (btnPromo) {
            const id = btnPromo.getAttribute('data-id');
            
            // Read target promo ID from select/input element inside the clicked item
            const itemCard = document.getElementById(`inboxItem_${id}`);
            const destSelect = itemCard ? itemCard.querySelector('.select-promo-dest') : null;
            let targetCardId = destSelect ? parseInt(destSelect.value, 10) : -1;
            
            const currentPromos = document.querySelectorAll('.promo-card-item');
            
            const item = await claimItem(id);
            if (item) {
                // If it is a new primary promotion (story, post, bio):
                if (item.type === 'story' || item.type === 'post' || item.type === 'bio') {
                    // Search if there is an empty promotion card already on the form
                    let emptyCard = null;
                    for (let i = 0; i < currentPromos.length; i++) {
                        const c = currentPromos[i];
                        const cId = c.id.split('_')[1];
                        const imgInput = c.querySelector(`input[name="promo_${cId}_img"]`);
                        const urlInput = c.querySelector(`input[name="promo_${cId}_url"]`);
                        const hasImg = imgInput && imgInput.files && imgInput.files.length > 0;
                        const hasUrl = urlInput && urlInput.value.trim() !== '';
                        if (!hasImg && !hasUrl) {
                            emptyCard = c;
                            break;
                        }
                    }
                    
                    if (emptyCard) {
                        targetCardId = parseInt(emptyCard.id.split('_')[1], 10);
                    } else {
                        btnAddPromotion.click();
                        targetCardId = promoCount - 1;
                    }
                } else {
                    // For sub-captures (reg_img, login_img, chat_img, reg_img_cajero)
                    if (currentPromos.length === 0) {
                        btnAddPromotion.click();
                        targetCardId = promoCount - 1;
                    } else if (targetCardId < 0) {
                        // Use the last active promo card
                        const lastCard = currentPromos[currentPromos.length - 1];
                        targetCardId = parseInt(lastCard.id.split('_')[1], 10);
                    }
                }
                
                const card = document.getElementById(`promoCard_${targetCardId}`);
                if (card) {
                    let dropzoneId = `dropzone_promo_${targetCardId}_img`; // default
                    let assignToExtra = false;
                    let extraLabel = "Captura adicional";
                    
                    if (item.type === 'reg_img') {
                        const accessType = card.querySelector('.promo-access-type').value;
                        if (accessType === 'direct') {
                            const mainSlot = card.querySelector(`input[name="promo_${targetCardId}_reg_img"]`);
                            if (mainSlot && mainSlot.files && mainSlot.files.length > 0) {
                                assignToExtra = true;
                                extraLabel = "Registro de casino adicional";
                            } else {
                                dropzoneId = `dropzone_promo_${targetCardId}_reg_img`;
                            }
                        } else {
                            const mainSlot = card.querySelector(`input[name="promo_${targetCardId}_reg_img_cajero"]`);
                            if (mainSlot && mainSlot.files && mainSlot.files.length > 0) {
                                assignToExtra = true;
                                extraLabel = "Registro de casino adicional";
                            } else {
                                dropzoneId = `dropzone_promo_${targetCardId}_reg_img_cajero`;
                            }
                        }
                    } else if (item.type === 'login_img') {
                        const accessType = card.querySelector('.promo-access-type').value;
                        if (accessType === 'direct') {
                            const mainSlot = card.querySelector(`input[name="promo_${targetCardId}_login_img"]`);
                            if (mainSlot && mainSlot.files && mainSlot.files.length > 0) {
                                assignToExtra = true;
                                extraLabel = "Ingreso de casino adicional";
                            } else {
                                dropzoneId = `dropzone_promo_${targetCardId}_login_img`;
                            }
                        } else {
                            const mainSlot = card.querySelector(`input[name="promo_${targetCardId}_login_img_cajero"]`);
                            if (mainSlot && mainSlot.files && mainSlot.files.length > 0) {
                                assignToExtra = true;
                                extraLabel = "Ingreso de casino adicional";
                            } else {
                                dropzoneId = `dropzone_promo_${targetCardId}_login_img_cajero`;
                            }
                        }
                    } else if (item.type === 'chat_img') {
                        const mainSlot = card.querySelector(`input[name="promo_${targetCardId}_chat_img"]`);
                        if (mainSlot && mainSlot.files && mainSlot.files.length > 0) {
                            assignToExtra = true;
                            extraLabel = "Chat de WhatsApp adicional";
                        } else {
                            dropzoneId = `dropzone_promo_${targetCardId}_chat_img`;
                        }
                        // Switch flow to cajero
                        const accessSelect = card.querySelector('.promo-access-type');
                        accessSelect.value = 'cajero';
                        accessSelect.dispatchEvent(new Event('change', { bubbles: true }));
                    } else if (item.type === 'reg_img_cajero') {
                        const mainSlot = card.querySelector(`input[name="promo_${targetCardId}_reg_img_cajero"]`);
                        const secondSlot = card.querySelector(`input[name="promo_${targetCardId}_login_img_cajero"]`);
                        if (mainSlot && (!mainSlot.files || mainSlot.files.length === 0)) {
                            dropzoneId = `dropzone_promo_${targetCardId}_reg_img_cajero`;
                        } else if (secondSlot && (!secondSlot.files || secondSlot.files.length === 0)) {
                            dropzoneId = `dropzone_promo_${targetCardId}_login_img_cajero`;
                        } else {
                            assignToExtra = true;
                            extraLabel = "Ingreso de casino adicional";
                        }
                        // Switch flow to cajero
                        const accessSelect = card.querySelector('.promo-access-type');
                        accessSelect.value = 'cajero';
                        accessSelect.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                    
                    // Assign image
                    if (assignToExtra) {
                        const addExtraBtn = card.querySelector('.btn-add-extra');
                        if (addExtraBtn) {
                            addExtraBtn.click();
                            const extrasList = card.querySelector('.extras-list');
                            const newExtraCard = extrasList.lastElementChild;
                            if (newExtraCard) {
                                const labelInput = newExtraCard.querySelector('.extra-label');
                                if (labelInput) labelInput.value = extraLabel;
                                const extraDropzone = newExtraCard.querySelector('.file-dropzone');
                                if (extraDropzone && item.screenshot) {
                                    const fileInput = extraDropzone.querySelector('.file-input');
                                    const fileKeyName = fileInput.getAttribute('name');
                                    const file = dataURLtoFile(item.screenshot, `${fileKeyName}.png`);
                                    const dataTransfer = new DataTransfer();
                                    dataTransfer.items.add(file);
                                    fileInput.files = dataTransfer.files;
                                    fileInput.dispatchEvent(new Event('change', { bubbles: true }));
                                }
                            }
                        }
                    } else {
                        const dropzone = document.getElementById(dropzoneId);
                        if (dropzone && item.screenshot) {
                            const fileInput = dropzone.querySelector('.file-input');
                            const file = dataURLtoFile(item.screenshot, `${item.type}_${targetCardId}.png`);
                            const dataTransfer = new DataTransfer();
                            dataTransfer.items.add(file);
                            fileInput.files = dataTransfer.files;
                            fileInput.dispatchEvent(new Event('change', { bubbles: true }));
                        }
                    }
                    
                    // Populate URL/Type if it's the primary promotion
                    if (item.type === 'story' || item.type === 'post' || item.type === 'bio') {
                        const urlInput = card.querySelector(`input[name="promo_${targetCardId}_url"]`);
                        if (urlInput) urlInput.value = item.url || '';
                        
                        const typeSelect = card.querySelector(`select[name="promo_${targetCardId}_type"]`);
                        if (typeSelect) {
                            typeSelect.value = (item.type === 'bio') ? 'bio' : item.type;
                            typeSelect.dispatchEvent(new Event('change', { bubbles: true }));
                        }
                    } else if (item.type === 'reg_img' || item.type === 'login_img') {
                        // Pre-fill casino site details if empty
                        const casinoUrlInputDirect = card.querySelector(`input[name="promo_${targetCardId}_redirection_url"]`);
                        if (casinoUrlInputDirect && !casinoUrlInputDirect.value.trim()) {
                            casinoUrlInputDirect.value = item.url || '';
                        }
                        const casinoUrlInputCajero = card.querySelector(`input[name="promo_${targetCardId}_casino_url"]`);
                        if (casinoUrlInputCajero && !casinoUrlInputCajero.value.trim()) {
                            casinoUrlInputCajero.value = item.url || '';
                        }
                    } else if (item.type === 'chat_img') {
                        // Pre-fill WhatsApp link if empty
                        const chatUrlInput = card.querySelector(`input[name="promo_${targetCardId}_cajero_url"]`);
                        if (chatUrlInput && !chatUrlInput.value.trim() && item.url.includes("whatsapp.com")) {
                            chatUrlInput.value = item.url || '';
                        }
                    }

                    // Auto-fill link sticker text if scraped from Instagram Stories
                    if (item.sticker_text) {
                        const stickerInput = card.querySelector(`input[name="promo_${targetCardId}_sticker_text"]`);
                        if (stickerInput) stickerInput.value = item.sticker_text;
                    }

                    // Auto-fill scraped credentials
                    if (item.username) {
                        const uInput = card.querySelector(`input[name="promo_${targetCardId}_username"]`);
                        if (uInput) uInput.value = item.username;
                        const ucInput = card.querySelector(`input[name="promo_${targetCardId}_username_cajero"]`);
                        if (ucInput) ucInput.value = item.username;
                    }
                    if (item.password) {
                        const pInput = card.querySelector(`input[name="promo_${targetCardId}_password"]`);
                        if (pInput) pInput.value = item.password;
                        const pcInput = card.querySelector(`input[name="promo_${targetCardId}_password_cajero"]`);
                        if (pcInput) pcInput.value = item.password;
                    }
                    if (item.email) {
                        const eInput = card.querySelector(`input[name="promo_${targetCardId}_email"]`);
                        if (eInput) eInput.value = item.email;
                    }
                    if (item.reg_method) {
                        const rSelect = card.querySelector(`select[name="promo_${targetCardId}_reg_method"]`);
                        if (rSelect) {
                            rSelect.value = item.reg_method;
                            rSelect.dispatchEvent(new Event('change', { bubbles: true }));
                        }
                    }
                    
                    // Scroll to newly updated card
                    card.scrollIntoView({ behavior: 'smooth' });
                }
                pollInbox();
            }
        } else if (btnDiscard) {
            const id = btnDiscard.getAttribute('data-id');
            await claimItem(id);
            pollInbox();
        }
    });
    
    // ==========================================
    // REPORTS HISTORY NAVIGATION & LOGIC
    // ==========================================
    const tabNewReport = document.getElementById('tabNewReport');
    const tabHistory = document.getElementById('tabHistory');
    const historySection = document.getElementById('historySection');
    const historySearchInput = document.getElementById('historySearchInput');
    const historyTableBody = document.getElementById('historyTableBody');
    
    let reportsData = []; // Cache reports list

    tabNewReport.addEventListener('click', () => {
        tabNewReport.classList.add('active');
        tabHistory.classList.remove('active');
        form.classList.remove('hidden');
        historySection.classList.add('hidden');
    });

    tabHistory.addEventListener('click', () => {
        tabHistory.classList.add('active');
        tabNewReport.classList.remove('active');
        form.classList.add('hidden');
        historySection.classList.remove('hidden');
        loadReportsHistory();
    });

    async function loadReportsHistory() {
        try {
            historyTableBody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align: center; padding: 2rem;">
                        <i class="fa-solid fa-spinner fa-spin" style="font-size: 1.5rem; color: var(--secondary); margin-bottom: 0.5rem; display: block;"></i>
                        Cargando historial...
                    </td>
                </tr>
            `;
            const response = await fetch('/api/reports/list');
            if (!response.ok) throw new Error('Error al obtener el historial');
            reportsData = await response.json();
            renderReportsHistory(reportsData);
        } catch (error) {
            console.error(error);
            historyTableBody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align: center; padding: 2rem; color: var(--danger-hover);">
                        <i class="fa-solid fa-triangle-exclamation" style="font-size: 1.5rem; margin-bottom: 0.5rem; display: block;"></i>
                        No se pudo cargar el historial de informes.
                    </td>
                </tr>
            `;
        }
    }

    function renderReportsHistory(reports) {
        if (reports.length === 0) {
            historyTableBody.innerHTML = `
                <tr>
                    <td colspan="5">
                        <div class="history-empty">
                            <i class="fa-solid fa-folder-open"></i>
                            <p>No se encontraron informes generados</p>
                            <span>Los informes que generes aparecerán listados aquí.</span>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        historyTableBody.innerHTML = reports.map(r => {
            const handleText = r.influencer_handle ? r.influencer_handle : '-';
            return `
                <tr id="reportRow_${r.id}">
                    <td class="muted-cell" style="white-space: nowrap;">${r.date_created}</td>
                    <td style="font-weight: 600;">${r.influencer_name}</td>
                    <td style="font-family: monospace; color: var(--secondary-hover);">${handleText}</td>
                    <td style="max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${r.filename}">
                        <i class="fa-regular fa-file-word" style="color: #2b579a; margin-right: 4px;"></i> ${r.filename}
                    </td>
                    <td>
                        <div class="history-actions">
                            <button type="button" class="btn-history-action btn-history-download" data-id="${r.id}" title="Descargar Word">
                                <i class="fa-solid fa-download"></i> Descargar
                            </button>
                            <button type="button" class="btn-history-action btn-history-load" data-id="${r.id}" title="Reutilizar Datos en Formulario">
                                <i class="fa-solid fa-file-import"></i> Reutilizar
                            </button>
                            <button type="button" class="btn-history-action btn-history-delete" data-id="${r.id}" title="Eliminar Informe">
                                <i class="fa-solid fa-trash-can"></i> Eliminar
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    // Search filter
    historySearchInput.addEventListener('input', () => {
        const query = historySearchInput.value.trim().toLowerCase();
        if (!query) {
            renderReportsHistory(reportsData);
            return;
        }
        const filtered = reportsData.filter(r => {
            const name = (r.influencer_name || '').toLowerCase();
            const handle = (r.influencer_handle || '').toLowerCase();
            const filename = (r.filename || '').toLowerCase();
            return name.includes(query) || handle.includes(query) || filename.includes(query);
        });
        renderReportsHistory(filtered);
    });

    // History list click events
    historyTableBody.addEventListener('click', async (e) => {
        const btnDownload = e.target.closest('.btn-history-download');
        const btnLoad = e.target.closest('.btn-history-load');
        const btnDelete = e.target.closest('.btn-history-delete');

        if (btnDownload) {
            const id = btnDownload.getAttribute('data-id');
            window.open(`/api/reports/download/${id}`, '_blank');
        } else if (btnLoad) {
            const id = parseInt(btnLoad.getAttribute('data-id'), 10);
            const report = reportsData.find(r => r.id === id);
            if (report && report.payload) {
                try {
                    const payload = JSON.parse(report.payload);
                    loadPayloadIntoForm(payload);
                } catch (err) {
                    console.error(err);
                    alert('Error al procesar los datos guardados de este informe.');
                }
            }
        } else if (btnDelete) {
            const id = parseInt(btnDelete.getAttribute('data-id'), 10);
            const row = document.getElementById(`reportRow_${id}`);
            if (confirm('¿Estás seguro de que deseas eliminar este informe del historial y borrar su archivo local?')) {
                try {
                    const response = await fetch(`/api/reports/delete/${id}`, { method: 'POST' });
                    if (response.ok) {
                        if (row) {
                            row.style.transition = 'opacity 0.3s ease';
                            row.style.opacity = '0';
                            setTimeout(() => {
                                row.remove();
                                if (historyTableBody.children.length === 0) {
                                    renderReportsHistory([]);
                                }
                            }, 300);
                        }
                        reportsData = reportsData.filter(r => r.id !== id);
                    } else {
                        const err = await response.json();
                        alert(`Error al eliminar: ${err.error || 'No se pudo realizar la acción.'}`);
                    }
                } catch (err) {
                    console.error(err);
                    alert('Ocurrió un error inesperado al intentar eliminar el informe.');
                }
            }
        }
    });

    function loadPayloadIntoForm(payload) {
        if (!payload) return;
        
        // 1. Populate basic fields
        if (payload.origin_type) {
            originType.value = payload.origin_type;
            originType.dispatchEvent(new Event('change', { bubbles: true }));
        }
        
        const fechaDeteccionInput = document.getElementById('fechaDeteccion');
        if (fechaDeteccionInput && payload.fecha_deteccion) {
            fechaDeteccionInput.value = payload.fecha_deteccion;
        }

        const expedienteCodeInput = document.getElementById('expedienteCode');
        if (expedienteCodeInput && payload.expediente_code) {
            expedienteCodeInput.value = payload.expediente_code;
        }

        const notaCodeInput = document.getElementById('notaCode');
        if (notaCodeInput && payload.nota_code) {
            notaCodeInput.value = payload.nota_code;
        }

        const fiscaliaCaseInput = document.getElementById('fiscaliaCase');
        if (fiscaliaCaseInput && payload.fiscalia_case) {
            fiscaliaCaseInput.value = payload.fiscalia_case;
        }

        const fechaRelevamientoInput = document.getElementById('fechaRelevamiento');
        if (fechaRelevamientoInput && payload.fecha_relevamiento) {
            fechaRelevamientoInput.value = payload.fecha_relevamiento;
        }

        const influencerFullnameInput = document.getElementById('influencerFullname');
        if (influencerFullnameInput && payload.influencer_fullname) {
            influencerFullnameInput.value = payload.influencer_fullname;
        }

        const influencerHandleInput = document.getElementById('influencerHandle');
        if (influencerHandleInput && payload.influencer_handle) {
            influencerHandleInput.value = payload.influencer_handle;
        }

        const influencerProfileUrlInput = document.getElementById('influencerProfileUrl');
        if (influencerProfileUrlInput && payload.influencer_profile_url) {
            influencerProfileUrlInput.value = payload.influencer_profile_url;
        }

        const influencerGenderSelect = document.getElementById('influencerGender');
        if (influencerGenderSelect && payload.influencer_gender) {
            influencerGenderSelect.value = payload.influencer_gender;
            influencerGenderSelect.dispatchEvent(new Event('change', { bubbles: true }));
        }

        const influencerFollowersInput = document.getElementById('influencerFollowers');
        if (influencerFollowersInput && payload.influencer_followers) {
            influencerFollowersInput.value = payload.influencer_followers;
        }

        const influencerStatusSelect = document.getElementById('influencerStatus');
        if (influencerStatusSelect && payload.influencer_status) {
            influencerStatusSelect.value = payload.influencer_status;
            influencerStatusSelect.dispatchEvent(new Event('change', { bubbles: true }));
        }

        const hasFiscaliaExtraIntroCheckbox = document.getElementById('hasFiscaliaExtraIntro');
        if (hasFiscaliaExtraIntroCheckbox) {
            hasFiscaliaExtraIntroCheckbox.checked = !!payload.has_fiscalia_extra_intro;
            hasFiscaliaExtraIntroCheckbox.dispatchEvent(new Event('change', { bubbles: true }));
        }

        const facebookProfileNameInput = document.getElementById('facebookProfileName');
        if (facebookProfileNameInput && payload.facebook_profile_name) {
            facebookProfileNameInput.value = payload.facebook_profile_name;
        }

        const facebookProfileUrlInput = document.getElementById('facebookProfileUrl');
        if (facebookProfileUrlInput && payload.facebook_profile_url) {
            facebookProfileUrlInput.value = payload.facebook_profile_url;
        }

        // 2. Clear existing promotions in form
        const currentPromotions = promotionsList.querySelectorAll('.promo-card-item');
        currentPromotions.forEach(c => c.remove());

        // 3. Re-add and populate promotions
        const promotions = payload.promotions || [];
        promotions.forEach((promo, idx) => {
            btnAddPromotion.click(); // Create a card
            
            // Get the card just created (which is the last child of promotionsList)
            const card = promotionsList.lastElementChild;
            if (!card) return;
            
            const cardIdAttr = card.id.split('_')[1];
            
            // Fill card fields
            const typeSelect = card.querySelector(`select[name="promo_${cardIdAttr}_type"]`);
            if (typeSelect && promo.promo_type) {
                typeSelect.value = promo.promo_type;
                typeSelect.dispatchEvent(new Event('change', { bubbles: true }));
            }

            const dateInput = card.querySelector(`input[name="promo_${cardIdAttr}_date"]`);
            if (dateInput && promo.promo_date) {
                dateInput.value = promo.promo_date;
            }

            const urlInput = card.querySelector(`input[name="promo_${cardIdAttr}_url"]`);
            if (urlInput && promo.promo_url) {
                urlInput.value = promo.promo_url;
            }

            const stickerInput = card.querySelector(`input[name="promo_${cardIdAttr}_sticker_text"]`);
            if (stickerInput && promo.sticker_text) {
                stickerInput.value = promo.sticker_text;
            }

            const accessTypeSelect = card.querySelector(`select[name="promo_${cardIdAttr}_access_type"]`);
            if (accessTypeSelect && promo.access_type) {
                accessTypeSelect.value = promo.access_type;
                accessTypeSelect.dispatchEvent(new Event('change', { bubbles: true }));
            }

            // Direct specific fields
            if (promo.access_type === 'direct') {
                const nameInput = card.querySelector(`input[name="promo_${cardIdAttr}_casino_name"]`);
                if (nameInput && promo.casino_name) nameInput.value = promo.casino_name;

                const redirectInput = card.querySelector(`input[name="promo_${cardIdAttr}_redirection_url"]`);
                if (redirectInput && promo.redirection_url) redirectInput.value = promo.redirection_url;

                const regMethodSelect = card.querySelector(`select[name="promo_${cardIdAttr}_reg_method"]`);
                if (regMethodSelect && promo.reg_method) {
                    regMethodSelect.value = promo.reg_method;
                    regMethodSelect.dispatchEvent(new Event('change', { bubbles: true }));
                }

                const promoCodeInput = card.querySelector(`input[name="promo_${cardIdAttr}_promo_code"]`);
                if (promoCodeInput && promo.promo_code) promoCodeInput.value = promo.promo_code;

                const userInput = card.querySelector(`input[name="promo_${cardIdAttr}_username"]`);
                if (userInput && promo.username) userInput.value = promo.username;

                const passInput = card.querySelector(`input[name="promo_${cardIdAttr}_password"]`);
                if (passInput && promo.password) passInput.value = promo.password;

                const emailInput = card.querySelector(`input[name="promo_${cardIdAttr}_email"]`);
                if (emailInput && promo.email) emailInput.value = promo.email;
            } else if (promo.access_type === 'cajero') {
                // Cajero specific fields
                const linkTypeSelect = card.querySelector(`select[name="promo_${cardIdAttr}_cajero_link_type"]`);
                if (linkTypeSelect && promo.cajero_link_type) {
                    linkTypeSelect.value = promo.cajero_link_type;
                    linkTypeSelect.dispatchEvent(new Event('change', { bubbles: true }));
                }

                const cajeroUrlInput = card.querySelector(`input[name="promo_${cardIdAttr}_cajero_url"]`);
                if (cajeroUrlInput && promo.cajero_url) cajeroUrlInput.value = promo.cajero_url;

                const phoneInput = card.querySelector(`input[name="promo_${cardIdAttr}_cajero_phone"]`);
                if (phoneInput && promo.cajero_phone) phoneInput.value = promo.cajero_phone;

                const nameCajeroInput = card.querySelector(`input[name="promo_${cardIdAttr}_cajero_name"]`);
                if (nameCajeroInput && promo.cajero_name) nameCajeroInput.value = promo.cajero_name;

                const msgInput = card.querySelector(`input[name="promo_${cardIdAttr}_cajero_message"]`);
                if (msgInput && promo.cajero_message) msgInput.value = promo.cajero_message;

                const statusSelect = card.querySelector(`select[name="promo_${cardIdAttr}_cajero_status"]`);
                if (statusSelect && promo.cajero_status) {
                    statusSelect.value = promo.cajero_status;
                    statusSelect.dispatchEvent(new Event('change', { bubbles: true }));
                }

                if (promo.cajero_status === 'created') {
                    const casUrlInput = card.querySelector(`input[name="promo_${cardIdAttr}_casino_url"]`);
                    if (casUrlInput && promo.casino_url) casUrlInput.value = promo.casino_url;

                    const casNameInput = card.querySelector(`input[name="promo_${cardIdAttr}_casino_name_cajero"]`);
                    if (casNameInput && promo.casino_name) casNameInput.value = promo.casino_name;

                    const userCajeroInput = card.querySelector(`input[name="promo_${cardIdAttr}_username_cajero"]`);
                    if (userCajeroInput && promo.username) userCajeroInput.value = promo.username;

                    const passCajeroInput = card.querySelector(`input[name="promo_${cardIdAttr}_password_cajero"]`);
                    if (passCajeroInput && promo.password) passCajeroInput.value = promo.password;

                    const newPassInput = card.querySelector(`input[name="promo_${cardIdAttr}_new_password"]`);
                    if (newPassInput && promo.new_password) newPassInput.value = promo.new_password;
                } else {
                    const casUrlPrepInput = card.querySelector(`input[name="promo_${cardIdAttr}_casino_url_prepago"]`);
                    if (casUrlPrepInput && promo.casino_url) casUrlPrepInput.value = promo.casino_url;

                    const prepMsgInput = card.querySelector(`input[name="promo_${cardIdAttr}_prepayment_msg"]`);
                    if (prepMsgInput && promo.prepayment_msg) prepMsgInput.value = promo.prepayment_msg;
                }

                const cvuInput = card.querySelector(`input[name="promo_${cardIdAttr}_payment_cvu"]`);
                if (cvuInput && promo.payment_cvu) cvuInput.value = promo.payment_cvu;

                const holderInput = card.querySelector(`input[name="promo_${cardIdAttr}_payment_holder"]`);
                if (holderInput && promo.payment_holder) holderInput.value = promo.payment_holder;

                const cuitInput = card.querySelector(`input[name="promo_${cardIdAttr}_payment_cuit"]`);
                if (cuitInput && promo.payment_cuit) cuitInput.value = promo.payment_cuit;

                const bankInput = card.querySelector(`input[name="promo_${cardIdAttr}_payment_bank"]`);
                if (bankInput && promo.payment_bank) bankInput.value = promo.payment_bank;
            }

            // Restore extra items labels
            const extras = promo.extras || [];
            const addExtraBtn = card.querySelector('.btn-add-extra');
            if (addExtraBtn) {
                extras.forEach((extra) => {
                    addExtraBtn.click();
                    const extrasList = card.querySelector('.extras-list');
                    const extraCard = extrasList.lastElementChild;
                    if (extraCard) {
                        const labelInput = extraCard.querySelector('.extra-label');
                        if (labelInput && extra.label) labelInput.value = extra.label;
                    }
                });
            }
        });

        // Switch tab back to creator
        tabNewReport.click();
    }

    // Start interval for polling (2.5s)
    setInterval(pollInbox, 2500);
    pollInbox();
});

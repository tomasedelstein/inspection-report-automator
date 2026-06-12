import os
import docx
from docx.shared import Pt, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH

def generate_docx_report(data, image_paths, template_path, output_path):
    """
    Generates a LOTBA Word report from form data and images using a clean base template.
    
    Parameters:
    - data (dict): JSON-like dictionary from the web form.
    - image_paths (dict): Maps HTML input name to temp file paths.
    - template_path (str): Path to clean_template.docx
    - output_path (str): Path where the generated docx will be saved.
    """
    doc = docx.Document(template_path)
    
    # 1. Title
    add_title(doc, "PROMOCIÓN DE JUEGO ONLINE NO AUTORIZADO" if data.get('origin_type') == 'fiscalia' else "PROMOCIÓN JUEGO ONLINE NO AUTORIZADO")
    
    # Extract variables
    influencer_fullname = data.get('influencer_fullname', '').strip()
    influencer_handle = data.get('influencer_handle', '').strip()
    # Format handle to have '@' if not present
    if influencer_handle and not influencer_handle.startswith('@'):
        influencer_handle = '@' + influencer_handle
        
    influencer_profile_url = data.get('influencer_profile_url', '').strip()
    influencer_gender = data.get('influencer_gender', 'masculino')
    influencer_followers = data.get('influencer_followers', '').strip()
    influencer_status = data.get('influencer_status', 'verificada') # verified / unverified
    
    pronoun_user = "usuaria" if influencer_gender == 'femenino' else "usuario"
    pronoun_title = "la señora" if influencer_gender == 'femenino' else "el señor"
    pronoun_title_cap = "La señora" if influencer_gender == 'femenino' else "El señor"
    pronoun_of = "de la señora" if influencer_gender == 'femenino' else "del señor"
    pronoun_attributed = "atribuido a la señora" if influencer_gender == 'femenino' else "atribuido al señor"
    
    verificada_text = ""
    if influencer_status == 'verificada':
        verificada_text = f"titular de una cuenta verificada con más de {influencer_followers} seguidores"
    else:
        verificada_text = f"presunta titular de una cuenta no verificada con más de {influencer_followers} seguidores" if influencer_gender == 'femenino' else f"presunto titular de una cuenta no verificada con más de {influencer_followers} seguidores"

    # 2. Intro Paragraph
    origin_type = data.get('origin_type', 'monitoreo')
    fecha_deteccion = data.get('fecha_deteccion', '')
    
    if origin_type == 'monitoreo':
        intro_text = (
            f"En el marco de las tareas que lleva adelante el Departamento de Planificación del Control de Juegos y Apuestas, "
            f"vinculadas a la detección y combate de la oferta y/o promoción de juego online no autorizado, se informa que el "
            f"día {fecha_deteccion} se detectó la promoción de juego online efectuada por {influencer_fullname}, {verificada_text}, "
            f"en la sección “Historias” del perfil {influencer_profile_url} de la red social Instagram."
        )
        add_body_paragraph(doc, intro_text)
        
    elif origin_type == 'expediente':
        expediente_code = data.get('expediente_code', '').strip()
        intro_text = (
            f"En el marco de las tareas que lleva adelante el Departamento de Planificación del Control de Juegos y Apuestas, "
            f"relacionadas a combatir la oferta y/o promoción de juego online no autorizado, y atento lo informado por "
            f"{expediente_code}, se hace saber que el día {fecha_deteccion} se detectó una nueva promoción de juego online "
            f"efectuada por {influencer_fullname} en la sección “Historia” de su perfil de la red social Instagram {influencer_profile_url}."
        )
        add_body_paragraph(doc, intro_text)
        
    elif origin_type == 'fiscalia':
        nota_code = data.get('nota_code', '').strip()
        fiscalia_case = data.get('fiscalia_case', '').strip()
        fecha_relevamiento = data.get('fecha_relevamiento', '')
        intro_text = (
            f"En atención a la Nota N° {nota_code}, remitida por el Departamento Asuntos Jurídicos, mediante la cual acompaña "
            f"el requerimiento efectuado por la Fiscalía Especializada en Juegos de Azar N° 20 (FEJA) de CABA, en el marco del "
            f"{fiscalia_case}, por el que se solicita la realización de tareas investigativas en fuentes abiertas a fin de determinar "
            f"la existencia de publicaciones vinculadas a juego ilegal realizadas por {influencer_fullname}, {pronoun_user} de la red social "
            f"Instagram “{influencer_handle}”, se detalla a continuación la información relevada por este Departamento con fecha {fecha_relevamiento}."
        )
        add_body_paragraph(doc, intro_text)
        
        # Additional explanation for FEJA (Kamila Franco case style)
        if data.get('has_fiscalia_extra_intro'):
            extra_intro = (
                f"Cabe señalar que, si bien al momento del relevamiento no se detectaron publicaciones con contenido vinculado "
                f"a juego online en el perfil de Instagram “{influencer_handle}” ({influencer_profile_url}), se advirtió que, en la "
                f"sección de biografía del perfil, se incluye un enlace que redirige al perfil de la red social Facebook "
                f"“{data.get('facebook_profile_name', '').strip()}” ({data.get('facebook_profile_url', '').strip()}), donde se detectaron "
                f"contenidos promocionales asociados a dicha actividad."
            )
            add_body_paragraph(doc, extra_intro)
            
            extra_intro_2 = (
                f"Cabe señalar que la cuenta de Facebook mencionada no se encuentra verificada por la plataforma. No obstante, "
                f"por la denominación del perfil, el contenido publicado y el enlace provisto en la biografía del perfil de Instagram "
                f"verificado, podría inferirse una posible vinculación con la influencer {influencer_fullname}."
            )
            add_body_paragraph(doc, extra_intro_2)

    # 3. Accompany Detail Paragraph
    if origin_type == 'fiscalia' and data.get('has_fiscalia_extra_intro'):
        add_body_paragraph(doc, "Página principal del perfil de Instagram:")
        add_image(doc, image_paths.get('profile_img'))
        
        add_body_paragraph(doc, "Página principal del perfil de Facebook:")
        add_image(doc, image_paths.get('facebook_profile_img'))
    else:
        # Standard Profile Screenshot (Only for monitoreo, optional for others)
        if image_paths.get('profile_img'):
            add_body_paragraph(doc, "Al respecto, se acompaña detalle de la promoción en cuestión:" if origin_type == 'monitoreo' else "Al respecto, se acompañan capturas de pantalla de la promoción en cuestión:")
            add_list_paragraph(doc, "Página principal del perfil de Instagram: ")
            add_image(doc, image_paths.get('profile_img'))
        else:
            add_body_paragraph(doc, "Al respecto, se acompaña detalle de la promoción en cuestión:" if origin_type == 'monitoreo' else "Al respecto, se acompañan capturas de pantalla de la promoción en cuestión:")

    # 4. Promotions Loop
    promotions = data.get('promotions', [])
    for idx, promo in enumerate(promotions):
        p_type = promo.get('promo_type', 'story') # story, post, fb_story, bio
        p_date = promo.get('promo_date', '')
        p_url = promo.get('promo_url', '').strip()
        
        # Title of the promotion
        if p_type == 'story':
            add_list_paragraph(doc, f"Historia publicada el día {p_date}:" if origin_type == 'fiscalia' else f"Historia publicada el día {p_date}")
        elif p_type == 'post':
            add_list_paragraph(doc, f"Publicación de fecha {p_date}:")
        elif p_type == 'fb_story':
            add_list_paragraph(doc, f"Historia publicada en Facebook el día {p_date}:")
        elif p_type == 'bio':
            add_list_paragraph(doc, f"Enlace provisto en la información principal del perfil:")

        if p_url:
            add_list_paragraph(doc, p_url)
            
        # Image of the promotion
        promo_img_key = f'promo_{idx}_img'
        add_image(doc, image_paths.get(promo_img_key))
        
        # Access details (Direct vs Intermediary)
        access_type = promo.get('access_type', 'direct') # direct, cajero
        
        if access_type == 'direct':
            sticker_text = promo.get('sticker_text', '').strip()
            sticker_clause = f" (“{sticker_text}”)" if sticker_text else ""
            redirection_url = promo.get('redirection_url', '').strip()
            casino_name = promo.get('casino_name', '').strip()
            
            p_redirect = (
                f"Al clickear sobre el enlace adjunto en la historia{sticker_clause}, " if p_type == 'story' or p_type == 'fb_story' else
                f"Al seleccionar el enlace incorporado en la historia{sticker_clause}, " if p_type == 'story' else
                f"El enlace “{redirection_url}”, provisto en la información principal del perfil, " if p_type == 'bio' else
                f"Al seleccionar el enlace promocionado, "
            )
            
            if p_type == 'bio':
                p_redirect += f"redirige de forma automática a la plataforma de juego online no autorizada denominada “{casino_name}” ({redirection_url})."
            else:
                p_redirect += f"redirige al sitio {redirection_url}, facilitando el acceso al formulario de registro de la plataforma de juego denominada “{casino_name}”."
                
            add_body_paragraph(doc, p_redirect)
            
            # If bio, they might have a registration description
            reg_method = promo.get('reg_method', 'one_click') # one_click, phone, email
            
            if reg_method == 'one_click':
                add_body_paragraph(doc, "Para la creación de una cuenta de juego, la plataforma ofrece cuatro modalidades de registro: “Por telefono”, “Por e-mail”, “Redes sociales y mensajería” y “Un clic”.")
                
                promo_code = promo.get('promo_code', '').strip()
                promo_clause = ""
                if promo_code:
                    promo_clause = f", utilizando el código “{promo_code}”, promocionado por {influencer_fullname},"
                else:
                    promo_clause = f" promocionado por {influencer_fullname},"
                    
                p_creation = (
                    f"Mediante la opción “Un clic”, el formulario de registración solicita únicamente la selección del país y la moneda, "
                    f"los cuales se encuentran precargados como “Argentina” y “Peso argentino (ARS)”, respectivamente, así como un campo "
                    f"destinado a la carga de un código promocional, en caso de poseerlo; haciéndose notar que{promo_clause} fue posible "
                    f"continuar con la creación de la cuenta de juego desde esta Ciudad Autónoma de Buenos Aires."
                )
                add_body_paragraph(doc, p_creation)
                
            elif reg_method == 'phone':
                add_body_paragraph(doc, "Para la creación de una cuenta de juego, la plataforma ofrece una única modalidad de registro mediante el ingreso de un número de teléfono celular y una contraseña.")
                add_body_paragraph(doc, "El formulario de registración solicita únicamente la carga de dichos datos. Se hace constar que fue posible efectuar la creación de la cuenta de juego desde esta Ciudad Autónoma de Buenos Aires.")
                
            elif reg_method == 'email':
                promo_code = promo.get('promo_code', '').strip()
                promo_clause = f" utilizando el código “{promo_code}”, promocionado por {influencer_fullname} en su perfil," if promo_code else ""
                
                p_creation = (
                    f"Para crear una cuenta de juego los datos requeridos son: consignar un nombre de usuario, correo electrónico, "
                    f"contraseña y la posibilidad de añadir un código referencial; haciéndose notar que{promo_clause} fue posible "
                    f"continuar con la creación de la cuenta desde esta Ciudad Autónoma de Buenos Aires."
                )
                add_body_paragraph(doc, p_creation)
                
                if p_type == 'bio':
                    add_body_paragraph(doc, "Cabe señalar que, para completar el proceso de alta, el usuario debe aceptar los Términos y Condiciones y la Política de Privacidad del sitio, así como declarar ser mayor de edad, sin que se visualicen mecanismos adicionales de verificación de identidad o validación etaria.")

            # Credentials details
            username = promo.get('username', '').strip()
            password = promo.get('password', '').strip()
            email = promo.get('email', '').strip()
            
            if username or password or email:
                if reg_method == 'one_click':
                    add_body_paragraph(doc, "Con posterioridad, el sitio web asigna de manera automática un usuario y una contraseña, conforme se detalla a continuación:")
                else:
                    add_body_paragraph(doc, "Con posterioridad, la cuenta queda habilitada y registrada con los datos de acceso que se detallan a continuación:")
                
                if username:
                    add_bullet_credentials(doc, "Usuario", username)
                if email:
                    add_bullet_credentials(doc, "Correo electrónico", email)
                if password:
                    add_bullet_credentials(doc, "Contraseña", password)
                    
                if promo_code and reg_method == 'email':
                    add_bullet_credentials(doc, "Código promocional", promo_code)

            # More info text
            p_more_info = (
                f"A mayor abundamiento, se acompañan capturas de pantalla que reflejan el acceso a la plataforma de juego "
                f"a través del enlace difundido por {influencer_fullname} en su historia de Instagram, así como el registro y el ingreso efectivo a la misma desde esta jurisdicción."
            )
            add_body_paragraph(doc, p_more_info)
            
            # Optional extra image for registration/login
            promo_reg_img_key = f'promo_{idx}_reg_img'
            if image_paths.get(promo_reg_img_key):
                add_image(doc, image_paths.get(promo_reg_img_key))
                
            promo_login_img_key = f'promo_{idx}_login_img'
            if image_paths.get(promo_login_img_key):
                add_image(doc, image_paths.get(promo_login_img_key))
                
        elif access_type == 'cajero':
            cajero_url = promo.get('cajero_url', '').strip()
            cajero_phone = promo.get('cajero_phone', '').strip()
            cajero_name = promo.get('cajero_name', '').strip()
            cajero_message = promo.get('cajero_message', '').strip()
            cajero_link_type = promo.get('cajero_link_type', 'whatsapp') # whatsapp, linktree, atom_bio
            
            sticker_text = promo.get('sticker_text', '').strip()
            sticker_clause = f" (“{sticker_text}”)" if sticker_text else ""
            p_redirect = f"Al seleccionar el enlace incorporado en la historia{sticker_clause}, este redirige " if p_type == 'story' or p_type == 'fb_story' else f"El enlace promocionado, al ser seleccionado, redirige "
            if cajero_link_type == 'whatsapp':
                p_redirect += f"a la aplicación de mensajería instantánea WhatsApp a través del enlace {cajero_url}, el cual facilita directamente a un chat con el usuario de dicha aplicación de número {cajero_phone}"
            elif cajero_link_type == 'atom_bio':
                p_redirect += f"a una página web intermediaria donde se alojarían múltiples enlaces de contacto que derivarían a plataformas de juego no autorizado, “atom bio” {cajero_url}, el cual facilita directamente a un chat con el usuario de dicha aplicación de número {cajero_phone}"
            else: # linktree or generic
                p_redirect += f"a una página web intermediaria “Linktree” {cajero_url}, el cual facilita el contacto directo con un chat de WhatsApp de número {cajero_phone}"
                
            if cajero_name:
                p_redirect += f" ({cajero_name})"
            p_redirect += "."
            
            if cajero_message:
                p_redirect += f" Debajo del nombre del usuario se puede visualizar el mensaje “{cajero_message}”." if cajero_link_type != 'whatsapp' else f" Al acceder al chat de WhatsApp se observa, como sugerencia para iniciar conversación, el mensaje predeterminado: “{cajero_message}”."
                
            add_body_paragraph(doc, p_redirect)
            
            # Cajero investigation text
            p_investigation = (
                f"En virtud de ello, se procedió a entablar conversación con el usuario de dicha aplicación de mensajería "
                f"a fin de analizar su actividad, ante la sospecha de que podría tratarse de un intermediario que cumpla la función de "
                f"crear cuentas de juego y cargar saldo en plataforma de juego en línea no autorizada por esta Sociedad."
            )
            add_body_paragraph(doc, p_investigation)
            
            cajero_status = promo.get('cajero_status', 'created') # created, prepago_required
            
            if cajero_status == 'created':
                p_obtained = (
                    f"En tal sentido, se acompañan los datos relevantes obtenidos de dicha comunicación y capturas de pantalla de la "
                    f"conversación y acceso a las plataformas de juego desde esta Ciudad Autónoma de Buenos Aires con el usuario y contraseña brindado:"
                )
                add_body_paragraph(doc, p_obtained)
                
                casino_url = promo.get('casino_url', '').strip()
                username = promo.get('username', '').strip()
                password = promo.get('password', '').strip()
                new_password = promo.get('new_password', '').strip()
                
                payment_cvu = promo.get('payment_cvu', '').strip()
                payment_holder = promo.get('payment_holder', '').strip()
                payment_cuit = promo.get('payment_cuit', '').strip()
                payment_bank = promo.get('payment_bank', '').strip()
                
                if casino_url:
                    add_bullet_credentials(doc, "Link plataforma de juego proporcionado", casino_url)
                if username:
                    add_bullet_credentials(doc, "Usuario asignado", username)
                if password:
                    add_bullet_credentials(doc, "Contraseña asignada", password)
                if new_password:
                    add_bullet_credentials(doc, "Nueva contraseña", new_password)
                    
                if payment_cvu:
                    cuit_clause = f", CUIT: {payment_cuit.strip()}" if payment_cuit and payment_cuit.strip().lower() not in ["no tiene", "no posee", "sin", "ninguno", "no", "n/a", ""] else ""
                    bank_clause = f"virtual “{payment_bank}”" if payment_bank else "virtual"
                    add_bullet_credentials(
                        doc, 
                        "CVU brindado para realizar transferencia" if payment_cvu.startswith('0000') else "CBU proporcionado para realizar la transferencia", 
                        f"{payment_cvu} (cuenta en billetera {bank_clause} a nombre de {payment_holder}{cuit_clause})"
                    )
                
                # Image attachments for chat
                p_more = (
                    f"A mayor abundamiento, se acompañan capturas de pantalla que acreditan el acceso a la plataforma de juego a través del "
                    f"enlace difundido por {pronoun_title} {influencer_fullname} en su historia de Instagram, así como el registro y el ingreso efectivo a la misma desde esta jurisdicción."
                )
                add_body_paragraph(doc, p_more)
                
                # Chat screenshots
                promo_chat_img_key = f'promo_{idx}_chat_img'
                if image_paths.get(promo_chat_img_key):
                    add_image(doc, image_paths.get(promo_chat_img_key))
                    
                promo_reg_img_key = f'promo_{idx}_reg_img'
                if image_paths.get(promo_reg_img_key):
                    add_image(doc, image_paths.get(promo_reg_img_key))
                    
                promo_login_img_key = f'promo_{idx}_login_img'
                if image_paths.get(promo_login_img_key):
                    add_image(doc, image_paths.get(promo_login_img_key))
                    
            elif cajero_status == 'prepago_required':
                prepayment_msg = promo.get('prepayment_msg', '').strip()
                p_obtained = (
                    f"En tal sentido, se acompañan los datos relevantes obtenidos de dicha comunicación y las capturas de pantalla de la "
                    f"conversación mantenida. Cabe destacar que no fue posible constatar el acceso a la plataforma de juego desde esta "
                    f"Ciudad Autónoma de Buenos Aires, en virtud de que el operador exigió la acreditación de una transferencia previa "
                    f"de dinero como condición excluyente para la creación y el otorgamiento de un usuario y contraseña “{prepayment_msg}”."
                )
                add_body_paragraph(doc, p_obtained)
                
                add_body_paragraph(doc, "A continuación, se detallan los datos proporcionados por el operador para la captación de apuestas:")
                
                casino_url = promo.get('casino_url', '').strip()
                payment_cvu = promo.get('payment_cvu', '').strip()
                payment_holder = promo.get('payment_holder', '').strip()
                payment_cuit = promo.get('payment_cuit', '').strip()
                payment_bank = promo.get('payment_bank', '').strip()
                
                if casino_url:
                    add_bullet_credentials(doc, "Link de la plataforma de juego proporcionado", casino_url)
                if payment_cvu:
                    cuit_clause = f", CUIT: {payment_cuit.strip()}" if payment_cuit and payment_cuit.strip().lower() not in ["no tiene", "no posee", "sin", "ninguno", "no", "n/a", ""] else ""
                    bank_clause = f"virtual “{payment_bank}”" if payment_bank else "virtual"
                    add_bullet_credentials(
                        doc, 
                        "Datos de pago", 
                        f"CVU {payment_cvu} (cuenta en billetera {bank_clause} a nombre de {payment_holder}{cuit_clause})"
                    )
                
                p_more = (
                    f"A mayor abundamiento, se acompañan capturas de pantalla que acreditan el acceso a la plataforma de juego a través del "
                    f"enlace que habría sido difundido por {pronoun_title} {influencer_fullname} en su historia de Instagram."
                )
                add_body_paragraph(doc, p_more)
                
                # Chat screenshots
                promo_chat_img_key = f'promo_{idx}_chat_img'
                if image_paths.get(promo_chat_img_key):
                    add_image(doc, image_paths.get(promo_chat_img_key))

        # Append extra screenshots (common to both direct and cajero)
        extras = promo.get('extras', [])
        for extra in extras:
            label = extra.get('label', 'Captura adicional').strip()
            file_key = extra.get('file_key')
            img_path = image_paths.get(file_key)
            if img_path:
                add_body_paragraph(doc, f"{label}:")
                add_image(doc, img_path)

        # Add horizontal separation if not the last promotion in the list
        if idx < len(promotions) - 1:
            # We can represent it with some spacing or horizontal dots
            add_body_paragraph(doc, "")

    # 5. Conclusions / Final Analysis
    # Decide closing logic based on access types present in promotions
    has_cajero = any(promo.get('access_type') == 'cajero' for promo in promotions)
    
    if origin_type == 'fiscalia':
        # Kamila Franco Style closing
        p_conclusion = (
            f"Habiéndose efectuado un análisis de las promociones antes detalladas, se concluye que desde perfiles de "
            f"redes sociales que podrían encontrarse vinculados o asociados a la influencer {influencer_fullname}, se "
            f"estaría participando en la captación de usuarios mediante la difusión de enlaces que redirigen a un contacto de "
            f"la aplicación de mensajería instantánea WhatsApp no autorizado por LOTBA para la comercialización de juego online."
        )
        add_body_paragraph(doc, p_conclusion)
        
        p_conclusion_2 = (
            f"La reiteración de este mecanismo, detectado a partir de historias publicadas en el perfil de Facebook "
            f"“{data.get('facebook_profile_name', '').strip()}” y en el perfil de Instagram “{influencer_handle}”, "
            f"permite inferir la existencia de una operatoria basada en la derivación de potenciales usuarios hacia un intermediario, "
            f"cuyo principal objetivo es facilitar el acceso a una plataforma de juego online no autorizada."
        )
        add_body_paragraph(doc, p_conclusion_2)
        
        add_cajero_functions_bullets(doc)
        
        # Age check statement
        cajero_whatsapp_name = promotions[0].get('cajero_name', '') if promotions else ''
        cajero_whatsapp_phone = promotions[0].get('cajero_phone', '') if promotions else ''
        cajero_casino_url = promotions[0].get('casino_url', '') if promotions else ''
        
        p_age_check = (
            f"Es dable mencionar que, conforme surge de las capturas de pantalla incorporadas al presente, el intermediario "
            f"contactado a través de la aplicación WhatsApp (usuario “{cajero_whatsapp_name}”, {cajero_whatsapp_phone}) no requirió "
            f"documentación ni efectuó verificación alguna respecto de la edad del potencial apostador al momento de gestionar la "
            f"creación de la cuenta de juego. Añádase a esto que, al momento de acceder a la plataforma {cajero_casino_url} mediante "
            f"las credenciales proporcionadas por el referido intermediario, se observó que la misma carece de un sistema o mecanismo "
            f"de verificación, lo que podría permitir el acceso a la actividad de juego por parte de personas menores de edad u otros grupos vulnerables."
        )
        add_body_paragraph(doc, p_age_check)
        
        # final sentence for fiscalia
        profiles_list_text = f"“{influencer_handle}”"
        if data.get('has_fiscalia_extra_intro'):
            profiles_list_text += f" y “{data.get('facebook_profile_name', '').strip()}”"
            
        p_final = (
            f"Por todo lo expuesto, y toda vez que LOTBA no otorgó autorización para llevar adelante las promociones antes "
            f"descriptas, se eleva el presente para su conocimiento y fines que estime corresponder, señalándose que, como "
            f"archivo de trabajo, se acompaña chat exportado desde la aplicación WhatsApp con el usuario {cajero_whatsapp_phone} "
            f"y grabación de las historias publicadas el día {fecha_deteccion} en los perfiles {profiles_list_text}."
        )
        add_body_paragraph(doc, p_final)

    elif has_cajero:
        # Standard Cajero closing (Tamara Baez / Antonella Verna style)
        p_conclusion = (
            f"Habiéndose efectuado un análisis de las promociones antes detalladas, se concluye que desde el perfil "
            f"{pronoun_attributed} {influencer_fullname}, se estaría participando en la captación de usuarios a través de la "
            f"recomendación a sus seguidores de perfiles de la aplicación de mensajería instantánea WhatsApp no autorizados "
            f"por LOTBA para la comercialización de juego online."
        )
        add_body_paragraph(doc, p_conclusion)
        
        p_conclusion_2 = (
            f"Este tipo de plataformas cuentan con intermediarios encargados de atraer potenciales apostadores. Para ello, se "
            f"promocionan a través de la recomendación de influencers, siendo estos quienes facilitarían al interesado la "
            f"comunicación directa con el intermediario de la plataforma de juego."
        )
        add_body_paragraph(doc, p_conclusion_2)
        
        add_cajero_functions_bullets(doc)
        
        p_age_check = (
            f"Es dable mencionar que, conforme surge de las capturas de pantalla incorporadas al presente de las conversaciones "
            f"establecidas, para la creación de una cuenta de juego, no se ha consultado la edad ni requerido algún tipo de "
            f"documentación que permita determinar la mayoría de edad. Añádase a esto que, al momento de ingresar a las "
            f"plataformas, se observó que las mismas no cuentan con un método o sistema que permita verificar la mayoría de edad."
        )
        add_body_paragraph(doc, p_age_check)
        
        p_final = (
            f"En virtud de lo expuesto, y toda vez que esta Sociedad no otorgó autorización para llevar adelante las "
            f"promociones antes descriptas, se remite el presente para su conocimiento y fines que estime corresponde."
        )
        add_body_paragraph(doc, p_final)
        
    else:
        # Direct Casino closing (1XBET / Betwinner / Lucky77 / Roobet style)
        p_conclusion = (
            f"Del análisis efectuado sobre la promoción descripta, se concluye que {influencer_fullname} participa en la "
            f"captación de usuarios mediante la recomendación a sus seguidores de una plataforma "
            f"no autorizada por esta Sociedad para la comercialización de juego online." if origin_type == 'monitoreo' else
            f"Del análisis efectuado sobre la promoción descripta, se concluye que {influencer_fullname} continúa participando "
            f"en la captación de usuarios mediante la recomendación a sus seguidores de una plataforma no autorizada por esta "
            f"Sociedad para la comercialización de juego online."
        )
        add_body_paragraph(doc, p_conclusion)
        
        p_conclusion_2 = (
            f"Las plataformas no autorizadas implementan esta modalidad de captación de apuestas y/o usuarios a través de "
            f"promociones realizadas por influencers, en las que se recomienda el sitio ilegal, se brindan las herramientas "
            f"necesarias para el acceso a la plataforma de juego y se ofrecen bonos por primer depósito, con el objetivo de "
            f"atraer a potenciales apostadores."
        )
        add_body_paragraph(doc, p_conclusion_2)
        
        # Check casino name from first direct promotion
        casino_name = promotions[0].get('casino_name', 'la plataforma') if promotions else 'la plataforma'
        reg_method = promotions[0].get('reg_method', 'one_click') if promotions else 'one_click'
        
        p_age_check = ""
        if reg_method == 'email':
            p_age_check = (
                f"Es dable mencionar que, conforme surge de las capturas incorporadas al presente, si bien el proceso de "
                f"registración requiere la aceptación de los Términos y Condiciones y la declaración de ser mayor de edad, "
                f"dicha manifestación resulta meramente declarativa, toda vez que el formulario de alta no solicita la fecha "
                f"de nacimiento ni cuenta con un sistema o mecanismo que permita verificar efectivamente la mayoría de edad del potencial apostador."
            )
        else:
            p_age_check = (
                f"Cabe señalar que, conforme surge de las capturas de pantalla incorporadas al presente, el formulario de "
                f"registro de la plataforma denominada “{casino_name}” no solicita la fecha de nacimiento ni cuenta con un "
                f"sistema o mecanismo que permita verificar de manera efectiva la mayoría de edad del potencial apostador."
            )
        add_body_paragraph(doc, p_age_check)
        
        p_final = (
            f"En virtud de lo expuesto, y toda vez que esta Sociedad no ha otorgado autorización para llevar adelante la "
            f"promoción descripta, se eleva el presente para su conocimiento y a los fines que estime corresponder."
        )
        add_body_paragraph(doc, p_final)

    doc.save(output_path)

# Helper Functions for formatting and styles
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

def make_bullet_point(p, num_id=1, ilvl_val=0):
    """
    Applies standard Word bullet point XML formatting to a 'List Paragraph' style paragraph.
    """
    pPr = p._p.get_or_add_pPr()
    numPr = OxmlElement('w:numPr')
    
    ilvl = OxmlElement('w:ilvl')
    ilvl.set(qn('w:val'), str(ilvl_val))
    numPr.append(ilvl)
    
    numId = OxmlElement('w:numId')
    numId.set(qn('w:val'), str(num_id))
    numPr.append(numId)
    
    pPr.append(numPr)

def add_title(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(12)
    run = p.add_run(text)
    run.font.name = 'Arial'
    run.font.size = Pt(14)
    run.font.bold = True
    run.font.underline = True
    return p

def add_body_paragraph(doc, text):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.line_spacing = 1.15
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    
    run = p.add_run(text)
    run.font.name = 'Arial'
    run.font.size = Pt(11)
    return p

def add_list_paragraph(doc, text):
    # Matches the 'List Paragraph' style with custom bullet numbering XML
    p = doc.add_paragraph(style='List Paragraph')
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.line_spacing = 1.15
    
    run = p.add_run(text)
    run.font.name = 'Arial'
    run.font.size = Pt(11)
    
    make_bullet_point(p)
    return p

def add_bullet_credentials(doc, label, value):
    # Adds a list item with a bullet point and bold label
    p = doc.add_paragraph(style='List Paragraph')
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.line_spacing = 1.15
    
    make_bullet_point(p)
    
    run_label = p.add_run(f"{label}: ")
    run_label.font.name = 'Arial'
    run_label.font.size = Pt(11)
    run_label.font.bold = True
    
    run_val = p.add_run(value)
    run_val.font.name = 'Arial'
    run_val.font.size = Pt(11)
    return p

def add_cajero_functions_bullets(doc):
    p_intro = doc.add_paragraph()
    p_intro.paragraph_format.space_after = Pt(4)
    p_intro.paragraph_format.line_spacing = 1.15
    run = p_intro.add_run(
        "Asimismo, las plataformas no autorizadas implementan esta dinámica para captar apuestas/usuarios "
        "utilizando un sistema, con características similares a una red de mercadeo, que incluye a intermediarios "
        "que cumplen las siguientes funciones:"
    )
    run.font.name = 'Arial'
    run.font.size = Pt(11)
    
    functions = [
        "Promoción de la plataforma de juego.",
        "Nuevos registros en plataformas (creación de usuarios y contraseñas).",
        "Administración de las cuentas de los apostadores (carga y retiro de fichas).",
        "Fondeo o carga del crédito necesario para la realización de apuestas en la plataforma.",
        "Retiro de fondos de los apostadores.",
        "Pago de premios."
    ]
    for fn in functions:
        p = doc.add_paragraph(style='List Paragraph')
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.line_spacing = 1.15
        
        make_bullet_point(p)
        
        run_text = p.add_run(fn)
        run_text.font.name = 'Arial'
        run_text.font.size = Pt(11)

def add_image(doc, img_path):
    """
    Inserts a centered image into the document, scaled to full text printable width (6.5 inches) if it exists.
    """
    if not img_path or not os.path.exists(img_path):
        return
    
    # Empty paragraph for spacing
    p_space1 = doc.add_paragraph()
    p_space1.paragraph_format.space_after = Pt(2)
    p_space1.paragraph_format.space_before = Pt(2)
    
    # Centered image paragraph
    p_img = doc.add_paragraph()
    p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_img.paragraph_format.space_after = Pt(6)
    
    run = p_img.add_run()
    # Image width set to exactly 6.5 inches to fill printable width
    run.add_picture(img_path, width=Inches(6.5))
    
    # Empty paragraph for spacing after
    p_space2 = doc.add_paragraph()
    p_space2.paragraph_format.space_after = Pt(6)

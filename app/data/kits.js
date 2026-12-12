// Action kits: what to do, what to gather, what to say, and letters to fill in.
// English and Spanish are written out in full. Other languages show the English text
// with a note. Spanish was written by AI and needs review by a native speaker.
//
// Facts here are general. Dates on the resident's own papers always win. Eviction
// deadlines changed in 2026, so no kit states a deadline as law: it says "usually"
// and sends the resident to legal aid. Verify every change with the sources listed.
//
// Letters use [[field]] placeholders. [[today]] is filled in by the app. Whatever the
// resident types stays on their screen: it is never sent anywhere or saved.

const L = (en, es) => ({ en, es });

export const FIELDS = {
  name: L('Your name', 'Su nombre'),
  phone: L('Your phone', 'Su teléfono'),
  address: L('Your address (stays on this screen)', 'Su dirección (solo se queda en esta pantalla)'),
  landlord: L('Landlord or property manager', 'Dueño o administrador'),
  rent_amount: L('Monthly rent ($)', 'Renta mensual ($)'),
  owed: L('Amount you owe ($)', 'Cantidad que debe ($)'),
  reason: L('Why you fell behind (one short sentence)', 'Por qué se atrasó (una frase corta)'),
  can_pay: L('Amount you can pay ($)', 'Cantidad que puede pagar ($)'),
  pay_date: L('By what date', 'Para qué fecha'),
  paid_through: L('Rent paid through (date)', 'Renta pagada hasta (fecha)'),
  problems: L('The problems (one per line)', 'Los problemas (uno por línea)'),
  date_started: L('When it started', 'Desde cuándo'),
  notice_date: L('Date you got the notice', 'Fecha en que recibió el aviso'),
  notice_type: L('What the notice says', 'Qué dice el aviso'),
  lease_end: L('Lease ends on', 'El contrato termina el'),
  court_date: L('Court date and place (if any)', 'Fecha y lugar de la corte (si hay)'),
  income: L('Monthly income ($)', 'Ingreso mensual ($)'),
  household: L('People in your home (names and ages)', 'Personas en su casa (nombres y edades)'),
  utility: L('Utility company', 'Compañía de servicios'),
  account: L('Account number', 'Número de cuenta'),
  amount_due: L('Amount due ($)', 'Cantidad que debe ($)'),
  cutoff_date: L('Shutoff date on the bill', 'Fecha de corte en la factura'),
  what: L('What is the problem', 'Cuál es el problema'),
  where: L('Where (street and cross street)', 'Dónde (calle y calle cruzada)'),
  when: L('When you noticed it', 'Cuándo lo notó'),
  agency: L('Office or agency', 'Oficina o agencia'),
  conditions: L('Health conditions', 'Condiciones de salud'),
  medicines: L('Medicines you take', 'Medicinas que toma'),
  insurance: L('Insurance (or "none")', 'Seguro (o "ninguno")'),
  language: L('Language you speak', 'Idioma que habla'),
  job_type: L('Work you are looking for', 'Trabajo que busca'),
  experience: L('Past jobs (one per line: place, what you did, how long)', 'Trabajos anteriores (uno por línea: lugar, qué hacía, cuánto tiempo)'),
  skills: L('What you do well (one per line)', 'Lo que sabe hacer bien (uno por línea)'),
  education: L('School or classes (any country)', 'Estudios o clases (de cualquier país)'),
  availability: L('Days and hours you can work', 'Días y horas en que puede trabajar'),
};

export const TEMPLATES = {
  payplan: {
    title: L('Letter asking your landlord for a payment plan', 'Carta para pedirle a su casero un plan de pagos'),
    help: L('Offering a plan in writing shows you tried. A landlord does not have to accept. Keep a copy and any reply.', 'Ofrecer un plan por escrito muestra que lo intentó. El casero no tiene que aceptar. Guarde una copia y cualquier respuesta.'),
    fields: ['name', 'phone', 'address', 'landlord', 'rent_amount', 'owed', 'reason', 'can_pay', 'pay_date'],
    body: L(
`[[today]]

To: [[landlord]]
From: [[name]]
Address: [[address]]
Phone: [[phone]]

Subject: Request for a payment plan for my rent

Dear [[landlord]],

I am writing about the rent for my home at [[address]]. My rent is $[[rent_amount]] a month. Right now I am behind by $[[owed]] because [[reason]].

I want to stay in my home and catch up. I can pay $[[can_pay]] by [[pay_date]]. I am also asking community programs for rent help, and I will send you proof as soon as I have it.

Please reply in writing to confirm that you agree to this plan. If you do not agree, please tell me in writing what you would accept.

Thank you,
[[name]]
[[phone]]

I am keeping a copy of this letter.
Sent by:  [ ] hand-delivered   [ ] certified mail   [ ] text or email`,
`[[today]]

Para: [[landlord]]
De: [[name]]
Dirección: [[address]]
Teléfono: [[phone]]

Asunto: Solicitud de un plan de pagos para mi renta

Estimado/a [[landlord]]:

Le escribo sobre la renta de mi casa en [[address]]. Mi renta es de $[[rent_amount]] al mes. Ahora estoy atrasado/a por $[[owed]] porque [[reason]].

Quiero quedarme en mi casa y ponerme al corriente. Puedo pagar $[[can_pay]] para el [[pay_date]]. También estoy pidiendo ayuda con la renta a programas de la comunidad, y le enviaré la prueba en cuanto la tenga.

Por favor responda por escrito para confirmar que acepta este plan. Si no lo acepta, por favor dígame por escrito qué sí aceptaría.

Gracias,
[[name]]
[[phone]]

Me quedo con una copia de esta carta.
Enviada por:  [ ] en mano   [ ] correo certificado   [ ] texto o correo electrónico`),
  },

  summary: {
    title: L('One-page summary to bring to legal aid', 'Resumen de una página para llevar a ayuda legal'),
    help: L('Lawyers and advocates have little time. A clear page helps them help you faster.', 'Los abogados y consejeros tienen poco tiempo. Una página clara les ayuda a ayudarle más rápido.'),
    fields: ['name', 'phone', 'language', 'address', 'landlord', 'rent_amount', 'lease_end', 'notice_date', 'notice_type', 'owed', 'court_date', 'problems', 'income', 'household'],
    body: L(
`MY SITUATION   (written [[today]])

Name: [[name]]
Phone: [[phone]]
Language I speak: [[language]]
Address: [[address]]

HOUSING
Landlord / manager: [[landlord]]
Rent per month: $[[rent_amount]]
Lease ends: [[lease_end]]
Date I got the notice: [[notice_date]]
What the notice says: [[notice_type]]
Amount the landlord says I owe: $[[owed]]
Court date and place: [[court_date]]

PROBLEMS IN THE HOME (not repaired)
[[problems]]

MY HOUSEHOLD
Monthly income: $[[income]]
People in my home: [[household]]

PAPERS I HAVE  (check each one)
[ ] The notice   [ ] Court papers   [ ] Lease
[ ] Rent receipts or bank records   [ ] Texts, emails or letters with the landlord
[ ] Photos of problems   [ ] My ID   [ ] Proof of income`,
`MI SITUACIÓN   (escrito el [[today]])

Nombre: [[name]]
Teléfono: [[phone]]
Idioma que hablo: [[language]]
Dirección: [[address]]

VIVIENDA
Casero / administrador: [[landlord]]
Renta al mes: $[[rent_amount]]
El contrato termina: [[lease_end]]
Fecha en que recibí el aviso: [[notice_date]]
Qué dice el aviso: [[notice_type]]
Cantidad que el casero dice que debo: $[[owed]]
Fecha y lugar de la corte: [[court_date]]

PROBLEMAS EN LA CASA (sin reparar)
[[problems]]

MI HOGAR
Ingreso mensual: $[[income]]
Personas en mi casa: [[household]]

PAPELES QUE TENGO  (marque cada uno)
[ ] El aviso   [ ] Papeles de la corte   [ ] El contrato
[ ] Recibos de renta o estados de cuenta   [ ] Textos, correos o cartas con el casero
[ ] Fotos de los problemas   [ ] Mi identificación   [ ] Prueba de ingresos`),
  },

  repair: {
    title: L('Written repair request to your landlord', 'Solicitud de reparación por escrito para su casero'),
    help: L('Texas tenants usually need to ask in writing. Send it by certified mail with return receipt (or another trackable way), or hand-deliver with a witness. Keep a copy and the receipt.', 'En Texas, los inquilinos normalmente deben pedirlo por escrito. Envíela por correo certificado con acuse de recibo (u otra forma con seguimiento), o entréguela en mano con un testigo. Guarde una copia y el recibo.'),
    fields: ['name', 'phone', 'address', 'landlord', 'problems', 'date_started', 'paid_through'],
    body: L(
`[[today]]

To: [[landlord]]
From: [[name]]
Address: [[address]]
Phone: [[phone]]

Subject: Written request for repairs

Dear [[landlord]],

I am a tenant at the address above. I am asking you to repair these problems:

[[problems]]

These problems started around [[date_started]]. They affect my health or safety. Please repair them as soon as possible. My rent is paid through [[paid_through]].

You can reach me at [[phone]] to arrange a time to come in.

Sincerely,
[[name]]

I am keeping a copy of this letter.
Sent by:  [ ] certified mail, return receipt   [ ] hand-delivered, witness: ____________`,
`[[today]]

Para: [[landlord]]
De: [[name]]
Dirección: [[address]]
Teléfono: [[phone]]

Asunto: Solicitud de reparaciones por escrito

Estimado/a [[landlord]]:

Soy inquilino/a en la dirección de arriba. Le pido que repare estos problemas:

[[problems]]

Estos problemas empezaron alrededor de [[date_started]]. Afectan mi salud o seguridad. Por favor repárelos lo antes posible. Mi renta está pagada hasta [[paid_through]].

Puede comunicarse conmigo al [[phone]] para acordar una hora para entrar.

Atentamente,
[[name]]

Me quedo con una copia de esta carta.
Enviada por:  [ ] correo certificado, acuse de recibo   [ ] en mano, testigo: ____________`),
  },

  utility: {
    title: L('Letter asking the utility for a payment plan', 'Carta para pedir un plan de pagos a la compañía de servicios'),
    help: L('Call first (see the script), then send this so there is a record. Ask about payment plans and assistance programs.', 'Llame primero (vea el guion) y luego envíe esto para que quede constancia. Pregunte por planes de pago y programas de ayuda.'),
    fields: ['name', 'phone', 'utility', 'account', 'amount_due', 'cutoff_date', 'can_pay', 'pay_date', 'reason'],
    body: L(
`[[today]]

To: [[utility]], Customer Service
From: [[name]]
Account number: [[account]]
Phone: [[phone]]

Subject: Request for a payment arrangement

Hello,

My bill shows $[[amount_due]] due, with a shutoff date of [[cutoff_date]]. I cannot pay the full amount now because [[reason]].

I can pay $[[can_pay]] by [[pay_date]]. Please set up a payment arrangement. Please also tell me about any bill assistance or discount programs I may qualify for, and what papers you need.

Please confirm in writing that service will stay on while we work this out.

Thank you,
[[name]]
[[phone]]`,
`[[today]]

Para: [[utility]], Servicio al Cliente
De: [[name]]
Número de cuenta: [[account]]
Teléfono: [[phone]]

Asunto: Solicitud de un acuerdo de pago

Hola:

Mi factura muestra $[[amount_due]] por pagar, con fecha de corte el [[cutoff_date]]. No puedo pagar todo ahora porque [[reason]].

Puedo pagar $[[can_pay]] para el [[pay_date]]. Por favor establezcan un acuerdo de pago. También díganme si hay programas de ayuda o descuento para los que pueda calificar y qué papeles necesitan.

Por favor confirmen por escrito que el servicio seguirá activo mientras lo resolvemos.

Gracias,
[[name]]
[[phone]]`),
  },

  household: {
    title: L('Household information sheet (for any application)', 'Hoja de información del hogar (para cualquier solicitud)'),
    help: L('Most programs ask the same questions. Fill this once and copy from it.', 'La mayoría de los programas hacen las mismas preguntas. Llénela una vez y copie de ella.'),
    fields: ['name', 'phone', 'address', 'household', 'income', 'rent_amount'],
    body: L(
`HOUSEHOLD INFORMATION   ([[today]])

Name: [[name]]
Phone: [[phone]]
Address: [[address]]

People who live with me (name, age, relationship):
[[household]]

Total monthly income before taxes: $[[income]]
Rent or mortgage per month: $[[rent_amount]]

Papers to have ready:
[ ] Photo ID   [ ] Proof of address (lease or a bill)   [ ] Proof of income (pay stubs or a letter)
[ ] Benefit letters (SNAP, Medicaid, SSI)   [ ] Birth dates for everyone in the home`,
`INFORMACIÓN DEL HOGAR   ([[today]])

Nombre: [[name]]
Teléfono: [[phone]]
Dirección: [[address]]

Personas que viven conmigo (nombre, edad, parentesco):
[[household]]

Ingreso total al mes antes de impuestos: $[[income]]
Renta o hipoteca al mes: $[[rent_amount]]

Papeles que debo tener listos:
[ ] Identificación con foto   [ ] Prueba de domicilio (contrato o una factura)   [ ] Prueba de ingresos (talones de pago o una carta)
[ ] Cartas de beneficios (SNAP, Medicaid, SSI)   [ ] Fechas de nacimiento de todos en la casa`),
  },

  health: {
    title: L('Health information sheet for the clinic', 'Hoja de información de salud para la clínica'),
    help: L('Bring this to the clinic or pharmacy so you do not have to remember everything.', 'Llévela a la clínica o farmacia para no tener que recordarlo todo.'),
    fields: ['name', 'phone', 'language', 'conditions', 'medicines', 'insurance', 'income', 'household'],
    body: L(
`HEALTH INFORMATION   ([[today]])

Name: [[name]]
Phone: [[phone]]
Language I speak (I need an interpreter): [[language]]

Health conditions: [[conditions]]
Medicines I take (name and dose): [[medicines]]
Insurance: [[insurance]]

Monthly income: $[[income]]
People in my home: [[household]]

Ask the clinic:
[ ] Do you have a sliding-scale (income-based) price?   [ ] Can I get a free interpreter?
[ ] Can you help me apply for a health program?   [ ] What papers should I bring?`,
`INFORMACIÓN DE SALUD   ([[today]])

Nombre: [[name]]
Teléfono: [[phone]]
Idioma que hablo (necesito intérprete): [[language]]

Condiciones de salud: [[conditions]]
Medicinas que tomo (nombre y dosis): [[medicines]]
Seguro: [[insurance]]

Ingreso mensual: $[[income]]
Personas en mi casa: [[household]]

Pregunte en la clínica:
[ ] ¿Tienen precios según el ingreso?   [ ] ¿Pueden darme un intérprete gratis?
[ ] ¿Pueden ayudarme a solicitar un programa de salud?   [ ] ¿Qué papeles debo llevar?`),
  },

  workprofile: {
    title: L('My work sheet (for applications and the career center)', 'Mi hoja de trabajo (para solicitudes y el centro de empleo)'),
    help: L('Fill this once. Copy it into an application, or print it and bring it. It works as a simple resume.', 'Llénela una vez. Cópiela en una solicitud, o imprímala y llévela. Sirve como un currículum sencillo.'),
    fields: ['name', 'phone', 'language', 'job_type', 'experience', 'skills', 'education', 'availability'],
    body: L(
`MY WORK SHEET   ([[today]])

Name: [[name]]
Phone: [[phone]]
Languages: [[language]]

Work I am looking for: [[job_type]]

Past jobs:
[[experience]]

What I do well:
[[skills]]

School or classes: [[education]]
Days and hours I can work: [[availability]]

References: [ ] Name and phone of someone who can say I work well`,
`MI HOJA DE TRABAJO   ([[today]])

Nombre: [[name]]
Teléfono: [[phone]]
Idiomas: [[language]]

Trabajo que busco: [[job_type]]

Trabajos anteriores:
[[experience]]

Lo que sé hacer bien:
[[skills]]

Estudios o clases: [[education]]
Días y horas en que puedo trabajar: [[availability]]

Referencias: [ ] Nombre y teléfono de alguien que pueda decir que trabajo bien`),
  },

  report: {
    title: L('Problem report for the city or agency', 'Reporte del problema para la ciudad o agencia'),
    help: L('A clear report with a place and a time gets handled faster. Add photos taken from a safe distance. Write down the ticket number you are given.', 'Un reporte claro con lugar y hora se atiende más rápido. Añada fotos tomadas desde una distancia segura. Anote el número de caso que le den.'),
    fields: ['agency', 'what', 'where', 'when', 'name', 'phone'],
    body: L(
`[[today]]

To: [[agency]]

I want to report a problem.

What: [[what]]
Where: [[where]]
When I noticed it: [[when]]

It affects people nearby. I have photos taken from a safe distance. Please tell me the ticket number and what happens next.

Name: [[name]]
Phone: [[phone]]`,
`[[today]]

Para: [[agency]]

Quiero reportar un problema.

Qué: [[what]]
Dónde: [[where]]
Cuándo lo noté: [[when]]

Afecta a personas cercanas. Tengo fotos tomadas desde una distancia segura. Por favor díganme el número de caso y qué sigue.

Nombre: [[name]]
Teléfono: [[phone]]`),
  },
};

const SLL = { label: 'Texas State Law Library: landlord-tenant guide', url: 'https://guides.sll.texas.gov/landlord-tenant-law' };
const TLH = { label: 'TexasLawHelp: repair rights', url: 'https://texaslawhelp.org/form/repair-rights' };

export const KITS = {
  eviction: {
    issues: ['eviction'],
    title: L('Eviction notice: your action kit', 'Aviso de desalojo: su kit de acción'),
    intro: L(
      'An eviction notice is a warning, not an eviction. Only a judge can order you to leave, and that comes after a court case. Do not ignore any paper, and do not miss any date on it.',
      'Un aviso de desalojo es una advertencia, no un desalojo. Solo un juez puede ordenar que se vaya, y eso viene después de un caso en la corte. No ignore ningún papel y no pierda ninguna fecha.'),
    timeline: [
      L('Notice. Your landlord gives you a written notice, often to leave or to pay. Your lease can change how many days you get. Read yours for the date.', 'Aviso. Su casero le da un aviso por escrito, a menudo para irse o para pagar. Su contrato puede cambiar cuántos días tiene. Lea el suyo para ver la fecha.'),
      L('Court case. If you do not pay or leave, the landlord can file an eviction case in Justice Court. You will get court papers.', 'Caso en la corte. Si no paga ni se va, el casero puede presentar un caso de desalojo en la Corte de Paz. Usted recibirá papeles de la corte.'),
      L('Hearing. The court sets a date, usually soon after the case is filed. You must go. If you do not, you can lose without being heard.', 'Audiencia. La corte fija una fecha, normalmente poco después de presentar el caso. Usted debe ir. Si no va, puede perder sin que lo escuchen.'),
      L('Judgment. The judge decides. Deadlines to appeal are very short, counted in days. Ask legal aid right away.', 'Sentencia. El juez decide. Los plazos para apelar son muy cortos, de pocos días. Pregunte a ayuda legal de inmediato.'),
      L('Only after a judgment can a constable remove you. A landlord cannot do it alone.', 'Solo después de una sentencia puede un alguacil sacarlo. El casero no puede hacerlo solo.'),
    ],
    timelineNote: L('This is the usual order. The dates on YOUR papers are what count.', 'Este es el orden habitual. Las fechas de SUS papeles son las que cuentan.'),
    checklist: [
      { group: L('Today', 'Hoy'), items: [
        L('Take photos of the notice: front, back, and where you found it.', 'Tome fotos del aviso: frente, reverso y dónde lo encontró.'),
        L('Write the date, the time and how it was delivered (door, mail, text).', 'Escriba la fecha, la hora y cómo se lo entregaron (puerta, correo, texto).'),
        L('Put every paper in one folder. Keep the originals.', 'Ponga todos los papeles en una carpeta. Guarde los originales.'),
        L('Call free tenant legal help (see Offices). Use the phone script below.', 'Llame a ayuda legal gratuita para inquilinos (vea Oficinas). Use el guion de abajo.'),
        L('Do not sign anything you do not understand.', 'No firme nada que no entienda.'),
      ] },
      { group: L('This week: gather your papers', 'Esta semana: reúna sus papeles'), items: [
        L('Your lease.', 'Su contrato de renta.'),
        L('Proof you paid rent: receipts, money order stubs, bank or app records.', 'Prueba de que pagó la renta: recibos, talones de giro postal, estados del banco o de la app.'),
        L('Texts, emails and letters with your landlord.', 'Textos, correos y cartas con su casero.'),
        L('Dated photos of any problems in the home that were not repaired.', 'Fotos con fecha de los problemas de la casa que no se repararon.'),
        L('Photo ID and proof of income.', 'Identificación con foto y prueba de ingresos.'),
        L('Write down what you owe, what you can pay, and when.', 'Anote cuánto debe, cuánto puede pagar y cuándo.'),
        L('If you are behind, call 2-1-1 and ask which rent help programs are open.', 'Si está atrasado/a, llame al 2-1-1 y pregunte qué programas de ayuda con la renta están abiertos.'),
      ] },
      { group: L('If you get court papers', 'Si recibe papeles de la corte'), items: [
        L('Put the hearing date, time and court address in your phone and on the wall.', 'Ponga la fecha, hora y dirección de la audiencia en su teléfono y en la pared.'),
        L('Bring your whole folder and your ID. Arrive early.', 'Lleve toda su carpeta y su identificación. Llegue temprano.'),
        L('Ask the court clerk before the hearing whether you can get an interpreter.', 'Pregunte al secretario de la corte antes de la audiencia si puede tener un intérprete.'),
      ] },
    ],
    dont: [
      L('Do not ignore court papers or skip the hearing.', 'No ignore los papeles de la corte ni falte a la audiencia.'),
      L('Do not move out only because of the notice. Talk to legal aid first.', 'No se mude solo por el aviso. Hable primero con ayuda legal.'),
      L('Do not pay cash without a receipt.', 'No pague en efectivo sin recibo.'),
      L('Do not pay anyone who promises to "stop the eviction" for a fee. Free legal help exists.', 'No pague a nadie que prometa "detener el desalojo" por una cuota. Existe ayuda legal gratuita.'),
    ],
    script: L(
`"Hello. My name is [your name]. I speak [your language]; I need an interpreter, please.
I live in [your city]. On [date] I got an eviction notice from my landlord.
My rent is $[amount] a month. I am behind $[amount].
The notice says [what it says]. I do [or do not] have court papers.
What are my options, and what papers should I bring?"`,
`"Hola. Me llamo [su nombre]. Hablo [su idioma]; necesito un intérprete, por favor.
Vivo en [su ciudad]. El [fecha] recibí un aviso de desalojo de mi casero.
Mi renta es de $[cantidad] al mes. Estoy atrasado/a $[cantidad].
El aviso dice [qué dice]. Sí [o no] tengo papeles de la corte.
¿Cuáles son mis opciones y qué papeles debo llevar?"`),
    templates: ['payplan', 'summary'],
    sources: [SLL, TLH],
  },

  rent_help: {
    issues: ['homeless_risk'],
    title: L('Cannot pay rent: your action kit', 'No puedo pagar la renta: su kit de acción'),
    intro: L(
      'Act before the rent is late if you can. Landlords and programs are more flexible early. Put everything in writing and keep copies.',
      'Actúe antes de que la renta se atrase si puede. Los caseros y los programas son más flexibles al principio. Ponga todo por escrito y guarde copias.'),
    timeline: [],
    checklist: [
      { group: L('Today', 'Hoy'), items: [
        L('Call 2-1-1 and ask which rent help programs are open for your city.', 'Llame al 2-1-1 y pregunte qué programas de ayuda con la renta están abiertos en su ciudad.'),
        L('Write what you owe, what you can pay, and what changed (job, health, hours).', 'Anote cuánto debe, cuánto puede pagar y qué cambió (trabajo, salud, horas).'),
        L('Send your landlord the payment plan letter below. Keep a copy.', 'Envíe a su casero la carta de plan de pagos de abajo. Guarde una copia.'),
      ] },
      { group: L('Papers most programs ask for', 'Papeles que piden la mayoría de los programas'), items: [
        L('Photo ID.', 'Identificación con foto.'),
        L('Your lease.', 'Su contrato de renta.'),
        L('Any late-rent or eviction notice.', 'Cualquier aviso de renta atrasada o desalojo.'),
        L('Proof of income, or a letter that says your income dropped.', 'Prueba de ingresos, o una carta que diga que bajaron sus ingresos.'),
        L('Your landlord\'s name, phone, and payment address.', 'Nombre, teléfono y dirección de pago de su casero.'),
      ] },
    ],
    dont: [
      L('Do not ignore the problem. A written offer shows you tried.', 'No ignore el problema. Una oferta por escrito muestra que lo intentó.'),
      L('Be careful with high-interest loans. Ask a nonprofit first.', 'Tenga cuidado con préstamos de interés alto. Pregunte primero a una organización sin fines de lucro.'),
    ],
    script: L(
`"Hello. My name is [your name]. I speak [your language]; I need an interpreter, please.
I live in [your city]. I am behind on rent and I am afraid of losing my home.
My rent is $[amount]. I owe $[amount]. [Say what changed.]
Are any rent help programs open, and what papers do I need?"`,
`"Hola. Me llamo [su nombre]. Hablo [su idioma]; necesito un intérprete, por favor.
Vivo en [su ciudad]. Estoy atrasado/a con la renta y temo perder mi casa.
Mi renta es de $[cantidad]. Debo $[cantidad]. [Diga qué cambió.]
¿Hay programas de ayuda con la renta abiertos y qué papeles necesito?"`),
    templates: ['payplan', 'household'],
    sources: [SLL],
  },

  repairs: {
    issues: ['unsafe_structure'],
    title: L('Repairs not done: your action kit', 'Reparaciones sin hacer: su kit de acción'),
    intro: L(
      'In Texas you usually need to ask your landlord for repairs in writing, and keep proof. Danger to life (gas smell, fire risk) is different: leave and call 911 or the utility.',
      'En Texas normalmente debe pedir las reparaciones a su casero por escrito y guardar pruebas. El peligro para la vida (olor a gas, riesgo de incendio) es distinto: salga y llame al 911 o a la compañía de servicios.'),
    timeline: [
      L('Ask in writing. Send the repair letter below, by certified mail with return receipt or another trackable way. Keep a copy.', 'Pida por escrito. Envíe la carta de abajo por correo certificado con acuse de recibo u otra forma con seguimiento. Guarde una copia.'),
      L('Wait a reasonable time. The law presumes 7 days is reasonable for most repairs, and urgent problems may need less.', 'Espere un tiempo razonable. La ley presume que 7 días es razonable para la mayoría de las reparaciones, y los problemas urgentes pueden requerir menos.'),
      L('If nothing happens, send a second written notice and call the city code office or tenant legal help.', 'Si no pasa nada, envíe un segundo aviso por escrito y llame a la oficina de códigos de la ciudad o a ayuda legal para inquilinos.'),
    ],
    timelineNote: L('The landlord generally does not have to act on repair requests if you are behind on rent when you ask. Ask legal aid before withholding rent or fixing it yourself.', 'Normalmente el casero no tiene que atender las solicitudes si usted está atrasado con la renta cuando las hace. Pregunte a ayuda legal antes de retener la renta o de arreglarlo usted mismo.'),
    checklist: [
      { group: L('Today', 'Hoy'), items: [
        L('Take dated photos or video of every problem.', 'Tome fotos o videos con fecha de cada problema.'),
        L('Make a list: what is broken, where, and since when.', 'Haga una lista: qué está dañado, dónde y desde cuándo.'),
        L('Fill in and send the repair letter. Keep the mail receipt.', 'Llene y envíe la carta de reparación. Guarde el recibo del correo.'),
      ] },
      { group: L('Keep a record', 'Lleve un registro'), items: [
        L('Save every text, email and letter with the landlord.', 'Guarde todos los textos, correos y cartas con el casero.'),
        L('Write down every call: date, who, what they said.', 'Anote cada llamada: fecha, con quién y qué dijeron.'),
        L('Check that your rent is paid and keep receipts.', 'Verifique que su renta esté pagada y guarde los recibos.'),
      ] },
      { group: L('If nothing is fixed', 'Si no arreglan nada'), items: [
        L('Report to the city code office (call 3-1-1 in Austin).', 'Reporte a la oficina de códigos de la ciudad (llame al 3-1-1 en Austin).'),
        L('Call tenant legal help with your photos and letters.', 'Llame a ayuda legal para inquilinos con sus fotos y cartas.'),
      ] },
    ],
    dont: [
      L('Do not stop paying rent without legal advice.', 'No deje de pagar la renta sin consejo legal.'),
      L('Do not rely on email or text alone as your repair request.', 'No dependa solo de un correo o texto como su solicitud de reparación.'),
    ],
    script: L(
`"Hello. My name is [your name]. I speak [your language]; I need an interpreter, please.
I rent in [your city]. My landlord has not repaired [problem] since [date].
I sent a written request on [date]. I have photos and copies.
What can I do next?"`,
`"Hola. Me llamo [su nombre]. Hablo [su idioma]; necesito un intérprete, por favor.
Rento en [su ciudad]. Mi casero no ha reparado [problema] desde [fecha].
Envié una solicitud por escrito el [fecha]. Tengo fotos y copias.
¿Qué puedo hacer ahora?"`),
    templates: ['repair', 'summary'],
    sources: [TLH, { label: 'Texas State Law Library: failure to repair', url: 'https://guides.sll.texas.gov/landlord-tenant-law/failure-to-repair' }],
  },

  utility: {
    issues: ['shutoff', 'bills'],
    title: L('Utility bill or shutoff: your action kit', 'Factura o corte de servicio: su kit de acción'),
    intro: L(
      'Call the utility BEFORE the shutoff date on your bill. Most have payment plans and assistance programs, but you have to ask.',
      'Llame a la compañía ANTES de la fecha de corte de su factura. La mayoría tiene planes de pago y programas de ayuda, pero hay que pedirlos.'),
    timeline: [],
    checklist: [
      { group: L('Today', 'Hoy'), items: [
        L('Find the shutoff date and the account number on your bill.', 'Encuentre la fecha de corte y el número de cuenta en su factura.'),
        L('Call the number printed on YOUR bill. Use the phone script.', 'Llame al número impreso en SU factura. Use el guion.'),
        L('Ask for a payment plan and for any assistance or discount program.', 'Pida un plan de pagos y cualquier programa de ayuda o descuento.'),
        L('Ask them to confirm the plan in writing or by email.', 'Pídales que confirmen el plan por escrito o por correo electrónico.'),
      ] },
      { group: L('Papers they may ask for', 'Papeles que pueden pedir'), items: [
        L('Your latest bill.', 'Su factura más reciente.'),
        L('Photo ID.', 'Identificación con foto.'),
        L('Proof of income or benefits.', 'Prueba de ingresos o beneficios.'),
        L('A doctor\'s letter if anyone at home uses medical equipment that needs power.', 'Una carta del médico si alguien en casa usa equipo médico que necesita electricidad.'),
      ] },
    ],
    dont: [
      L('Do not pay anyone who calls or texts threatening a shutoff in minutes. Hang up and call the number on your bill.', 'No pague a nadie que llame o mande textos amenazando con un corte en minutos. Cuelgue y llame al número de su factura.'),
      L('Do not wait until the shutoff date.', 'No espere hasta la fecha de corte.'),
    ],
    script: L(
`"Hello. My name is [your name]. I speak [your language]; I need an interpreter, please.
My account number is [number]. My bill is $[amount] and the shutoff date is [date].
I cannot pay all of it now. I can pay $[amount] by [date].
Can I set up a payment plan, and are there assistance programs I can apply for?"`,
`"Hola. Me llamo [su nombre]. Hablo [su idioma]; necesito un intérprete, por favor.
Mi número de cuenta es [número]. Mi factura es de $[cantidad] y la fecha de corte es [fecha].
No puedo pagar todo ahora. Puedo pagar $[cantidad] para el [fecha].
¿Puedo establecer un plan de pagos y hay programas de ayuda a los que pueda aplicar?"`),
    templates: ['utility', 'household'],
    sources: [],
  },

  food: {
    issues: ['food'],
    title: L('Need food: your action kit', 'Necesito comida: su kit de acción'),
    intro: L(
      'You can do two things at once: get food today from a pantry, and apply for a program that helps every month.',
      'Puede hacer dos cosas a la vez: conseguir comida hoy en una despensa y solicitar un programa que ayuda cada mes.'),
    timeline: [],
    checklist: [
      { group: L('Today', 'Hoy'), items: [
        L('Call 2-1-1 or the food bank to find a pantry open near you. Rules and hours differ, so call first.', 'Llame al 2-1-1 o al banco de alimentos para encontrar una despensa abierta cerca. Las reglas y horarios cambian, llame primero.'),
        L('Bring bags or a box. Ask if you need an ID.', 'Lleve bolsas o una caja. Pregunte si necesita identificación.'),
      ] },
      { group: L('This week: apply for monthly help', 'Esta semana: solicite ayuda mensual'), items: [
        L('Apply for SNAP (food benefits). Ask 2-1-1 how to apply.', 'Solicite SNAP (beneficios de comida). Pregunte al 2-1-1 cómo solicitar.'),
        L('If someone is pregnant or there is a child under 5, ask about WIC.', 'Si alguien está embarazada o hay un niño menor de 5 años, pregunte por WIC.'),
        L('If you have children in school, ask the school about free or reduced meals.', 'Si tiene hijos en la escuela, pregunte a la escuela por comidas gratis o a precio reducido.'),
        L('Fill in the household sheet below so you have the answers ready.', 'Llene la hoja del hogar de abajo para tener las respuestas listas.'),
      ] },
    ],
    dont: [
      L('Do not give up if the first pantry is closed. Try the next one.', 'No se dé por vencido si la primera despensa está cerrada. Pruebe la siguiente.'),
    ],
    script: L(
`"Hello. I speak [your language]; I need an interpreter, please.
I live in [your city]. I need food for [number] people.
Where is a food pantry open today, and how do I apply for SNAP?"`,
`"Hola. Hablo [su idioma]; necesito un intérprete, por favor.
Vivo en [su ciudad]. Necesito comida para [número] personas.
¿Dónde hay una despensa abierta hoy y cómo solicito SNAP?"`),
    templates: ['household'],
    sources: [],
  },

  health: {
    issues: ['prescription', 'health_general'],
    title: L('Health care without insurance: your action kit', 'Atención médica sin seguro: su kit de acción'),
    intro: L(
      'Low-cost and free care exists. Clinics often charge by income, and some programs help you apply for coverage. Ask.',
      'Existe atención gratuita y de bajo costo. Las clínicas a menudo cobran según el ingreso y algunos programas ayudan a solicitar cobertura. Pregunte.'),
    timeline: [],
    checklist: [
      { group: L('Today', 'Hoy'), items: [
        L('Call a clinic from the Offices tab and ask for the income-based price.', 'Llame a una clínica de la pestaña Oficinas y pregunte por el precio según el ingreso.'),
        L('Ask for a free interpreter when you book.', 'Pida un intérprete gratis al hacer la cita.'),
        L('If you need a prescription, ask the pharmacist for the cash price and ask the clinic about low-cost refills.', 'Si necesita una receta, pregunte al farmacéutico el precio en efectivo y pregunte a la clínica por resurtidos de bajo costo.'),
      ] },
      { group: L('Bring', 'Lleve'), items: [
        L('Photo ID.', 'Identificación con foto.'),
        L('Proof of income and proof of address.', 'Prueba de ingresos y de domicilio.'),
        L('Your medicines, or a list of them.', 'Sus medicinas, o una lista.'),
        L('The health information sheet below.', 'La hoja de información de salud de abajo.'),
      ] },
    ],
    dont: [
      L('Do not skip medicine to save money without talking to a clinic or pharmacist first.', 'No deje de tomar medicina para ahorrar sin hablar antes con una clínica o farmacéutico.'),
      L('In a medical emergency, call 911. Do not wait for an appointment.', 'En una emergencia médica, llame al 911. No espere una cita.'),
    ],
    script: L(
`"Hello. I speak [your language]; I need an interpreter, please.
I live in [your city] and I do not have health insurance.
Do you have an income-based price, and can you help me apply for a health program?
What should I bring?"`,
`"Hola. Hablo [su idioma]; necesito un intérprete, por favor.
Vivo en [su ciudad] y no tengo seguro médico.
¿Tienen precios según el ingreso y pueden ayudarme a solicitar un programa de salud?
¿Qué debo llevar?"`),
    templates: ['health'],
    sources: [],
  },

  legal: {
    issues: ['legal_general'],
    title: L('Need a lawyer: your action kit', 'Necesito un abogado: su kit de acción'),
    intro: L(
      'Free legal aid exists for people with low income, but lawyers have limited time. A short, clear summary gets you help faster.',
      'Existe ayuda legal gratuita para personas con bajos ingresos, pero los abogados tienen poco tiempo. Un resumen corto y claro le consigue ayuda más rápido.'),
    timeline: [],
    checklist: [
      { group: L('Today', 'Hoy'), items: [
        L('Write down what happened, in order, with dates.', 'Anote lo que pasó, en orden y con fechas.'),
        L('Gather every paper about the problem: notices, court papers, contracts, letters.', 'Reúna todos los papeles del problema: avisos, papeles de la corte, contratos, cartas.'),
        L('Fill in the summary below and bring or send it when you call.', 'Llene el resumen de abajo y llévelo o envíelo cuando llame.'),
      ] },
      { group: L('When you call', 'Cuando llame'), items: [
        L('Say the deadline first if you have one (a court date, a notice date).', 'Diga primero el plazo si tiene uno (fecha de corte, fecha del aviso).'),
        L('Ask what they need from you and how long it takes.', 'Pregunte qué necesitan de usted y cuánto tiempo toma.'),
      ] },
    ],
    dont: [
      L('Do not miss a court date while waiting for a lawyer. Go, and tell the judge you are looking for legal help.', 'No falte a una fecha de la corte mientras espera a un abogado. Vaya y diga al juez que busca ayuda legal.'),
    ],
    script: L(
`"Hello. My name is [your name]. I speak [your language]; I need an interpreter, please.
I need free legal help with [the problem]. My deadline is [date, if any].
My income is about $[amount] a month for [number] people.
Can I send you a short summary?"`,
`"Hola. Me llamo [su nombre]. Hablo [su idioma]; necesito un intérprete, por favor.
Necesito ayuda legal gratuita con [el problema]. Mi plazo es [fecha, si hay].
Mi ingreso es de unos $[cantidad] al mes para [número] personas.
¿Puedo enviarles un resumen corto?"`),
    templates: ['summary'],
    sources: [],
  },

  report: {
    issues: ['creek_pollution', 'storm_drain', 'pothole', 'power_outage', 'water_problem'],
    title: L('Report a problem: your action kit', 'Reportar un problema: su kit de acción'),
    intro: L(
      'City and state offices act on reports with a clear place and time. A good report takes five minutes.',
      'Las oficinas de la ciudad y del estado actúan sobre reportes con lugar y hora claros. Un buen reporte toma cinco minutos.'),
    timeline: [],
    checklist: [
      { group: L('Today', 'Hoy'), items: [
        L('Stay at a safe distance. Do not touch water, wires or chemicals.', 'Manténgase a una distancia segura. No toque agua, cables ni químicos.'),
        L('Take photos or video from a safe place. Note the date and time.', 'Tome fotos o video desde un lugar seguro. Anote la fecha y la hora.'),
        L('Write the exact place: street and nearest cross street.', 'Escriba el lugar exacto: calle y la calle cruzada más cercana.'),
        L('Report it to the right office (see Offices). Use the report below.', 'Repórtelo a la oficina correcta (vea Oficinas). Use el reporte de abajo.'),
        L('Write down the ticket number you are given.', 'Anote el número de caso que le den.'),
      ] },
      { group: L('Follow up', 'Dé seguimiento'), items: [
        L('If nothing happens in a few days, call again and give the ticket number.', 'Si no pasa nada en unos días, llame otra vez y dé el número de caso.'),
      ] },
    ],
    dont: [
      L('Do not enter floodwater, touch downed lines, or go near a strong chemical smell. Call 911 if anyone is in danger.', 'No entre en agua de inundación, no toque cables caídos ni se acerque a un olor químico fuerte. Llame al 911 si alguien está en peligro.'),
    ],
    script: L(
`"Hello. I speak [your language]; I need an interpreter, please.
I want to report [the problem] at [street and cross street].
I noticed it on [date and time]. I have photos.
What is my ticket number, and what happens next?"`,
`"Hola. Hablo [su idioma]; necesito un intérprete, por favor.
Quiero reportar [el problema] en [calle y calle cruzada].
Lo noté el [fecha y hora]. Tengo fotos.
¿Cuál es mi número de caso y qué sigue?"`),
    templates: ['report'],
    sources: [],
  },

  work: {
    issues: ['work'],
    title: L('Find work or classes: your guide', 'Buscar trabajo o clases: su guía'),
    intro: L(
      'You do not need perfect English or a resume to start. Free career centers and classes can help with both. Begin with the work sheet below and one phone call.',
      'No necesita inglés perfecto ni currículum para empezar. Los centros de empleo y las clases gratis ayudan con ambas cosas. Empiece con la hoja de trabajo de abajo y una llamada.'),
    timeline: [],
    checklist: [
      { group: L('Today', 'Hoy'), items: [
        L('Fill in the work sheet below: past jobs, what you do well, when you can work. Past jobs in any country count.', 'Llene la hoja de trabajo de abajo: trabajos anteriores, lo que sabe hacer, cuándo puede trabajar. Los trabajos de cualquier país cuentan.'),
        L('Call the free career center and ask for help finding work. You can ask for an interpreter.', 'Llame al centro de empleo gratuito y pida ayuda para buscar trabajo. Puede pedir intérprete.'),
      ] },
      { group: L('This week', 'Esta semana'), items: [
        L('Ask the career center about job clubs, workshops, and training. Ask if any are free for you.', 'Pregunte en el centro de empleo por clubes de empleo, talleres y capacitación. Pregunte si alguno es gratis para usted.'),
        L('Ask about free English classes, and about classes to finish school (GED), if you want them.', 'Pregunte por clases de inglés gratis y por clases para terminar la escuela (GED), si las quiere.'),
        L('Ask what you need to bring to apply. Offices can tell you which ID and papers they ask for.', 'Pregunte qué debe llevar para solicitar. Las oficinas le dicen qué identificación y papeles piden.'),
        L('Have one phone number and a voicemail message that sounds professional, so employers can reach you.', 'Tenga un número de teléfono y un mensaje de voz serio, para que los empleadores puedan contactarlo.'),
      ] },
      { group: L('Before an interview', 'Antes de una entrevista'), items: [
        L('Practice saying out loud: who you are, what work you have done, and why you want this job.', 'Practique en voz alta: quién es, qué trabajo ha hecho y por qué quiere este trabajo.'),
        L('Know how you will get there and how long it takes. Arrive 10 minutes early.', 'Sepa cómo llegará y cuánto tarda. Llegue 10 minutos antes.'),
      ] },
    ],
    dont: [
      L('Do not pay anyone to give you a job or to "guarantee" one. Career centers and job clubs listed here are free.', 'No pague a nadie por darle un trabajo ni por "garantizarlo". Los centros de empleo y clubes de aquí son gratis.'),
      L('Do not put your full ID number or bank details on a resume or an online form you do not trust.', 'No ponga su número de identificación completo ni datos del banco en un currículum o formulario en línea en el que no confíe.'),
    ],
    script: L(
`"Hello. I speak [your language]; I need an interpreter, please.
I live in [your city]. I am looking for work as [kind of work].
Can I come in for free help with my resume and job search?
What should I bring, and are there free English or GED classes?"`,
`"Hola. Hablo [su idioma]; necesito un intérprete, por favor.
Vivo en [su ciudad]. Busco trabajo de [tipo de trabajo].
¿Puedo ir para recibir ayuda gratis con mi currículum y mi búsqueda?
¿Qué debo llevar y hay clases gratis de inglés o de GED?"`),
    templates: ['workprofile'],
    sources: [],
  },

  pets: {
    issues: ['pets'],
    title: L('Help for your pet: your guide', 'Ayuda para su mascota: su guía'),
    intro: L(
      'Your pet is family. Hard times do not mean you have to give it up. Free food and support may be available.',
      'Su mascota es de la familia. Los tiempos difíciles no significan que deba entregarla. Puede haber comida y apoyo gratis.'),
    timeline: [],
    checklist: [
      { group: L('Today', 'Hoy'), items: [
        L('Call the pet pantry listed below and ask for dog or cat food. Help is once a month, as available.', 'Llame a la despensa de mascotas de abajo y pida comida para perro o gato. La ayuda es una vez al mes, según haya.'),
        L('Ask if they can also help with supplies like a leash, crate or litter.', 'Pregunte si también pueden ayudar con artículos como correa, jaula o arena.'),
      ] },
      { group: L('If you may lose your home', 'Si puede perder su vivienda'), items: [
        L('Ask for help keeping your pet before giving it up. Say you are in a hard time and want to keep your family together.', 'Pida ayuda para conservar a su mascota antes de entregarla. Diga que pasa por un momento difícil y quiere mantener unida a su familia.'),
        L('Tell the shelter or housing office you have a pet. Ask which places accept pets.', 'Avise al refugio o a la oficina de vivienda que tiene una mascota. Pregunte qué lugares las aceptan.'),
      ] },
    ],
    dont: [
      L('Do not leave a pet alone without food or water, or tied up outside in heat or cold. Ask for help first.', 'No deje a una mascota sin comida ni agua, ni atada afuera con calor o frío. Pida ayuda primero.'),
    ],
    script: L(
`"Hello. I live in [your city]. I am going through a hard time and need help feeding my [dog/cat].
I have [number] pet(s). Can I get pet food, and how does it work?
Is there help for vet costs or for keeping my pet if I lose my home?"`,
`"Hola. Vivo en [su ciudad]. Estoy pasando un momento difícil y necesito ayuda para alimentar a mi [perro/gato].
Tengo [número] mascota(s). ¿Puedo recibir comida y cómo funciona?
¿Hay ayuda para gastos del veterinario o para conservar a mi mascota si pierdo mi vivienda?"`),
    templates: [],
    sources: [],
  },

  general: {
    issues: ['general'],
    title: L('Papers to have ready for any help', 'Papeles que debe tener listos para cualquier ayuda'),
    intro: L(
      'Most programs ask for the same things. Having them ready saves days.',
      'La mayoría de los programas piden lo mismo. Tenerlos listos ahorra días.'),
    timeline: [],
    checklist: [
      { group: L('Gather', 'Reúna'), items: [
        L('Photo ID for adults.', 'Identificación con foto para los adultos.'),
        L('Proof of address: a lease or a recent bill.', 'Prueba de domicilio: un contrato o una factura reciente.'),
        L('Proof of income: pay stubs, a letter from your job, or a benefits letter.', 'Prueba de ingresos: talones de pago, una carta de su trabajo o una carta de beneficios.'),
        L('Names and birth dates of everyone in your home.', 'Nombres y fechas de nacimiento de todos en su casa.'),
        L('Any notice or letter about your problem.', 'Cualquier aviso o carta sobre su problema.'),
      ] },
      { group: L('Then', 'Después'), items: [
        L('Call 2-1-1 and say your language. Ask what you may qualify for.', 'Llame al 2-1-1 y diga su idioma. Pregunte para qué puede calificar.'),
      ] },
    ],
    dont: [],
    script: L(
`"Hello. I speak [your language]; I need an interpreter, please.
I live in [your city]. I need help with [the problem].
What programs may I qualify for, and what papers should I bring?"`,
`"Hola. Hablo [su idioma]; necesito un intérprete, por favor.
Vivo en [su ciudad]. Necesito ayuda con [el problema].
¿Para qué programas puedo calificar y qué papeles debo llevar?"`),
    templates: ['household'],
    sources: [],
  },
};

// Kit ids for a report's issues, most relevant first, at most two.
export function kitsForIssues(issueIds) {
  const out = [];
  for (const id of issueIds) {
    for (const [kitId, kit] of Object.entries(KITS)) {
      if (kit.issues.includes(id) && !out.includes(kitId)) out.push(kitId);
    }
  }
  return out.slice(0, 2);
}

// Progress stages: the timeline board for each problem. The resident ticks them off, each gets
// the date it was ticked. Kept on the resident's device only; never sent anywhere.
KITS.eviction.stages = [
  L('I got the notice', 'Recibí el aviso'),
  L('Photos taken, papers in one folder', 'Fotos tomadas, papeles en una carpeta'),
  L('Called free tenant legal help', 'Llamé a ayuda legal gratuita'),
  L('Lease and rent proof gathered', 'Reuní el contrato y las pruebas de pago'),
  L('Payment plan letter sent', 'Envié la carta de plan de pagos'),
  L('Court date saved (if I got court papers)', 'Fecha de la corte guardada (si recibí papeles)'),
  L('Resolved or next step agreed', 'Resuelto o siguiente paso acordado'),
];
KITS.rent_help.stages = [
  L('Called 2-1-1 about rent help', 'Llamé al 2-1-1 por ayuda con la renta'),
  L('Papers gathered', 'Papeles reunidos'),
  L('Payment plan letter sent', 'Carta de plan de pagos enviada'),
  L('Applied to a program', 'Solicité a un programa'),
  L('Got an answer', 'Recibí una respuesta'),
  L('Rent plan agreed', 'Plan de renta acordado'),
];
KITS.repairs.stages = [
  L('Photos and list of problems made', 'Fotos y lista de problemas hechas'),
  L('Repair letter sent in a way I can prove', 'Carta de reparación enviada de forma comprobable'),
  L('Waited a reasonable time (about 7 days)', 'Esperé un tiempo razonable (unos 7 días)'),
  L('Second notice or code report made', 'Segundo aviso o reporte a códigos hecho'),
  L('Repairs done', 'Reparaciones hechas'),
];
KITS.utility.stages = [
  L('Found the shutoff date and account number', 'Encontré la fecha de corte y el número de cuenta'),
  L('Called the utility', 'Llamé a la compañía'),
  L('Payment plan agreed', 'Plan de pagos acordado'),
  L('Applied for bill assistance', 'Solicité ayuda con la factura'),
  L('Plan confirmed in writing', 'Plan confirmado por escrito'),
];
KITS.food.stages = [
  L('Found a pantry open near me', 'Encontré una despensa abierta cerca'),
  L('Got food today', 'Conseguí comida hoy'),
  L('Applied for SNAP', 'Solicité SNAP'),
  L('Asked about WIC or school meals', 'Pregunté por WIC o comidas escolares'),
];
KITS.health.stages = [
  L('Called a clinic', 'Llamé a una clínica'),
  L('Booked a visit and asked for an interpreter', 'Hice una cita y pedí intérprete'),
  L('Brought papers and medicine list', 'Llevé papeles y lista de medicinas'),
  L('Applied for a health program', 'Solicité un programa de salud'),
  L('Got care or medicine', 'Recibí atención o medicina'),
];
KITS.legal.stages = [
  L('Wrote what happened, with dates', 'Escribí lo que pasó, con fechas'),
  L('Gathered my papers', 'Reuní mis papeles'),
  L('Called free legal aid', 'Llamé a ayuda legal gratuita'),
  L('Sent my summary', 'Envié mi resumen'),
  L('Appointment set', 'Cita programada'),
];
KITS.report.stages = [
  L('Photos taken from a safe place', 'Fotos tomadas desde un lugar seguro'),
  L('Reported to the right office', 'Reportado a la oficina correcta'),
  L('Got a ticket number', 'Obtuve un número de caso'),
  L('Followed up', 'Di seguimiento'),
  L('Problem fixed', 'Problema resuelto'),
];
KITS.general.stages = [
  L('ID and proof of income gathered', 'Identificación y prueba de ingresos reunidas'),
  L('Called 2-1-1', 'Llamé al 2-1-1'),
  L('Applied to a program', 'Solicité a un programa'),
];
KITS.work.stages = [
  L('Filled in my work sheet', 'Llené mi hoja de trabajo'),
  L('Called the free career center', 'Llamé al centro de empleo gratuito'),
  L('Asked about classes or training', 'Pregunté por clases o capacitación'),
  L('Sent my first application', 'Envié mi primera solicitud'),
  L('Had an interview', 'Tuve una entrevista'),
  L('Got a job or a next step', 'Conseguí trabajo o un siguiente paso'),
];
KITS.pets.stages = [
  L('Called the pet pantry', 'Llamé a la despensa de mascotas'),
  L('Got food or supplies', 'Recibí comida o artículos'),
  L('Asked about help keeping my pet', 'Pregunté por ayuda para conservar a mi mascota'),
];

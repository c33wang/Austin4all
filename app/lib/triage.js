// Rule-based triage: what kind of problem, how urgent, first steps, who to contact.
// Claude can refine this, but these rules always run and safety rules always win.
//
// Urgency:
//   red    = danger now: call 911 (or 988) first
//   orange = act today or tomorrow
//   yellow = act this week
//   green  = information or routine request
//
// Steps are written here, not by AI. English and Spanish for everything; the
// safety steps (red issues) also in Vietnamese, Chinese and Arabic.
// All non-English text needs native-speaker review.

export const URGENCY_ORDER = ['green', 'yellow', 'orange', 'red'];
export const NEEDS = ['housing', 'basics', 'health', 'crisis', 'legal', 'services', 'environment', 'work'];

const S = (en, es, more = {}) => ({ en, es, ...more });

export const ISSUES = {
  gas_leak: {
    needs: ['services', 'environment'], urgency: 'red', contacts: ['911', '@gas'],
    keywords: ['smell gas', 'gas smell', 'gas leak', 'smells like gas', 'olor a gas', 'huele a gas', 'fuga de gas', 'mùi ga', 'rò rỉ ga', 'rò ga', '煤气味', '燃气泄漏', '煤气泄漏', '天然气', 'رائحة غاز', 'تسرب غاز', 'تسرب الغاز'],
    steps: {
      en: ['Leave the building now. Take people and pets.', 'Do not turn lights or switches on or off, do not light anything, and do not use a phone until you are outside.', 'From outside, call 911, then the gas company.'],
      es: ['Salga del edificio ahora. Lleve a las personas y mascotas.', 'No prenda ni apague luces o interruptores, no encienda nada y no use el teléfono hasta estar afuera.', 'Desde afuera, llame al 911 y luego a la compañía de gas.'],
      vi: ['Rời khỏi nhà ngay. Đưa người và thú cưng ra ngoài.', 'Không bật hay tắt đèn, công tắc, không đốt lửa, không dùng điện thoại cho đến khi ra ngoài.', 'Khi đã ra ngoài, gọi 911, sau đó gọi công ty ga.'],
      zh: ['立即离开建筑物，带上家人和宠物。', '不要开关电灯或任何开关，不要点火，到室外之前不要使用电话。', '到室外后拨打 911，然后联系燃气公司。'],
      ar: ['غادر المبنى الآن مع الأشخاص والحيوانات الأليفة.', 'لا تشعل أو تطفئ الأضواء أو المفاتيح، ولا تشعل أي شيء، ولا تستخدم الهاتف حتى تصبح في الخارج.', 'من الخارج، اتصل بالرقم 911 ثم بشركة الغاز.'],
    },
  },
  crisis: {
    needs: ['crisis', 'health'], urgency: 'red', contacts: ['988', '@crisis-local', '911'],
    keywords: ['suicide', 'kill myself', 'end my life', 'hurt myself', 'want to die', 'self harm', 'suicidio', 'matarme', 'quitarme la vida', 'hacerme daño', 'quiero morir', 'tự tử', 'muốn chết', 'tự làm hại', '自杀', '想死', '伤害自己', 'انتحار', 'أقتل نفسي', 'أريد أن أموت', 'إيذاء نفسي'],
    steps: {
      en: ['If someone is in danger right now, call 911.', 'Call or text 988 any time. It is free and private.', 'Stay with the person if you can, and remove things they could use to hurt themselves.'],
      es: ['Si alguien está en peligro ahora mismo, llame al 911.', 'Llame o envíe un mensaje al 988 a cualquier hora. Es gratis y privado.', 'Quédese con la persona si puede y retire objetos que pueda usar para hacerse daño.'],
      vi: ['Nếu có người đang gặp nguy hiểm ngay bây giờ, gọi 911.', 'Gọi hoặc nhắn tin 988 bất cứ lúc nào. Miễn phí và kín đáo.', 'Ở bên người đó nếu có thể, và cất đi những vật có thể gây hại.'],
      zh: ['如果有人现在有危险，请拨打 911。', '随时拨打或发短信到 988，免费且保密。', '尽量陪在对方身边，并拿走可能用来伤害自己的物品。'],
      ar: ['إذا كان أحد في خطر الآن، اتصل بالرقم 911.', 'اتصل أو أرسل رسالة إلى 988 في أي وقت. مجاني وسري.', 'ابقَ مع الشخص إن استطعت، وأبعد الأشياء التي قد يستخدمها لإيذاء نفسه.'],
    },
  },
  domestic_violence: {
    needs: ['crisis', 'housing'], urgency: 'red', contacts: ['911', '@dv', '211'],
    keywords: ['hit me', 'hits me', 'beat me', 'beats me', 'choked me', 'strangled me', 'hurts me', 'abusive', 'abuser', 'domestic violence', 'threatened to kill', 'afraid of my husband', 'afraid of my boyfriend', 'afraid of my partner',
      'me pega', 'me pegó', 'me golpea', 'me golpeó', 'me maltrata', 'violencia doméstica', 'violencia familiar', 'me amenazó', 'me amenaza', 'miedo de mi esposo', 'miedo de mi pareja',
      'bạo lực gia đình', 'đánh tôi', '家暴', '家庭暴力', '打我', 'عنف أسري', 'يضربني', 'عنف منزلي'],
    steps: {
      en: ['If you are in danger right now, call 911.', 'Call a domestic violence hotline below, any time. It is free and private. They can help you plan how to leave safely and find a shelter for you and your children.', 'If you can, keep your phone, IDs, medicines and your children\'s papers where you can grab them fast.'],
      es: ['Si está en peligro ahora mismo, llame al 911.', 'Llame a una línea contra la violencia doméstica de abajo, a cualquier hora. Es gratis y privado. Le ayudan a planear cómo salir con seguridad y a encontrar un refugio para usted y sus hijos.', 'Si puede, tenga su teléfono, identificaciones, medicinas y los papeles de sus hijos donde pueda tomarlos rápido.'],
      vi: ['Nếu quý vị đang gặp nguy hiểm ngay bây giờ, gọi 911.', 'Gọi một đường dây nóng về bạo lực gia đình bên dưới, bất cứ lúc nào. Miễn phí và kín đáo. Họ giúp quý vị lập kế hoạch rời đi an toàn và tìm nơi trú ẩn cho quý vị và con cái.', 'Nếu có thể, để điện thoại, giấy tờ tùy thân, thuốc và giấy tờ của con ở nơi lấy nhanh được.'],
      zh: ['如果您现在有危险，请拨打 911。', '随时拨打下面的家庭暴力热线。免费且保密。他们可以帮您安全离开，并为您和孩子找到庇护所。', '如果可以，把手机、证件、药物和孩子的文件放在能迅速拿到的地方。'],
      ar: ['إذا كنت في خطر الآن، اتصل بالرقم 911.', 'اتصل بأحد خطوط العنف الأسري أدناه في أي وقت. مجاني وسري. يساعدونك على التخطيط للمغادرة بأمان وإيجاد مأوى لك ولأطفالك.', 'إن استطعت، احتفظ بهاتفك وهوياتك وأدويتك وأوراق أطفالك في مكان يسهل أخذها منه بسرعة.'],
    },
  },
  flood_danger: {
    needs: ['environment', 'services'], urgency: 'red', contacts: ['911', '@city-services'],
    keywords: ['water coming in', 'water in my house', 'water rising', 'trapped', 'car in water', 'inundando mi casa', 'agua entrando', 'agua subiendo', 'atrapado', 'nước vào nhà', 'nước dâng', 'bị kẹt', '水进屋', '水位上涨', '被困', 'المياه تدخل', 'ارتفاع المياه', 'محاصر'],
    steps: {
      en: ['Move to higher ground now. Never walk or drive through flood water: turn around, don\'t drown.', 'Call 911 if anyone is trapped or water is rising.', 'Stay away from power lines and electrical outlets near water.'],
      es: ['Suba a un lugar alto ahora. Nunca camine ni maneje por agua de inundación.', 'Llame al 911 si alguien está atrapado o el agua sigue subiendo.', 'Aléjese de cables eléctricos y enchufes cerca del agua.'],
      vi: ['Lên chỗ cao ngay. Không bao giờ đi bộ hay lái xe qua nước lũ.', 'Gọi 911 nếu có người bị kẹt hoặc nước đang dâng.', 'Tránh xa dây điện và ổ cắm gần nước.'],
      zh: ['立即转移到高处。切勿步行或开车穿过洪水。', '如有人被困或水位上涨，请拨打 911。', '远离水边的电线和插座。'],
      ar: ['انتقل إلى مكان مرتفع الآن. لا تمشِ أو تقد أبدًا في مياه الفيضان.', 'اتصل بالرقم 911 إذا كان أحد محاصرًا أو كانت المياه ترتفع.', 'ابتعد عن خطوط الكهرباء والمقابس القريبة من الماء.'],
    },
  },
  downed_line: {
    needs: ['services'], urgency: 'red', contacts: ['911', '@power'],
    keywords: ['downed power line', 'power line down', 'wire down', 'sparking', 'cable caído', 'cable de luz caído', 'chispas', 'dây điện đứt', 'dây điện rơi', '电线掉落', '电线断了', 'سلك كهرباء ساقط'],
    steps: {
      en: ['Stay at least 35 feet away and keep others away.', 'Call 911, then report it to the power company.'],
      es: ['Manténgase al menos a 10 metros y mantenga a otros lejos.', 'Llame al 911 y luego repórtelo a la compañía de luz.'],
      vi: ['Đứng cách xa ít nhất 10 mét và giữ người khác tránh xa.', 'Gọi 911, sau đó báo cho công ty điện.'],
      zh: ['至少远离 10 米，并让他人远离。', '拨打 911，然后报告电力公司。'],
      ar: ['ابقَ على بعد 10 أمتار على الأقل وأبعد الآخرين.', 'اتصل بالرقم 911 ثم أبلغ شركة الكهرباء.'],
    },
  },
  eviction: {
    needs: ['housing', 'legal'], urgency: 'orange', contacts: ['@tenant-help', '@legal-aid', '@rent-help', '211'],
    keywords: ['eviction', 'evict', 'notice to vacate', 'kick me out', 'landlord wants me', 'desalojo', 'desalojar', 'aviso de desalojo', 'me quieren sacar', 'đuổi nhà', 'thông báo dọn đi', 'chủ nhà muốn', '驱逐', '赶我走', '搬离通知', 'إخلاء', 'إشعار إخلاء', 'المالك يريد'],
    steps: {
      en: ['Keep every paper you get. Take a photo of the notice.', 'Call tenant or legal help today. Say you have a notice and read them the dates on it.', 'Never miss a court date written on any court papers. Going to court gives you a chance to explain and ask for time.'],
      es: ['Guarde todos los papeles. Tome una foto del aviso.', 'Llame hoy a la ayuda para inquilinos o legal. Diga que tiene un aviso y lea las fechas.', 'Nunca falte a una fecha de corte escrita en papeles de la corte. Ir a la corte le da la oportunidad de explicar y pedir tiempo.'],
    },
  },
  homeless_risk: {
    needs: ['housing', 'basics'], urgency: 'orange', contacts: ['@rent-help', '@homeless', '@family-shelter', '@tenant-help', '211'],
    keywords: ['homeless', 'nowhere to stay', 'sleeping in my car', 'sleeping in our car', 'sleep in my car', 'living in my car', 'living in our car', 'durmiendo en el carro', 'durmiendo en mi carro', 'durmiendo en el coche', 'vivo en mi carro', 'viviendo en el carro', 'vivimos en el carro', 'place to stay', 'can\'t pay rent', 'cannot pay rent', 'unable to pay rent', 'shelter', 'sin hogar', 'no puedo pagar la renta', 'refugio', 'dónde quedarme', 'vô gia cư', 'không trả được tiền nhà', 'chỗ ở', '无家可归', '付不起房租', '住的地方', '庇护所', 'بلا مأوى', 'لا أستطيع دفع الإيجار', 'مأوى'],
    steps: {
      en: ['If you still have your home, ask for rent help this week, before an eviction case starts.', 'If you may lose it, call 2-1-1 and the shelter and housing contacts below today. Family shelters fill up, so call early and call more than one.', 'Keep IDs, birth certificates, medicines and children\'s school and medical papers together in one bag.'],
      es: ['Si todavía tiene su casa, pida ayuda con la renta esta semana, antes de que empiece un caso de desalojo.', 'Si puede perderla, llame hoy al 2-1-1 y a los contactos de refugio y vivienda de abajo. Los refugios se llenan; llame temprano y a más de uno.', 'Guarde identificaciones, actas de nacimiento, medicinas y papeles escolares y médicos de los niños en una sola bolsa.'],
    },
  },
  shutoff: {
    needs: ['basics', 'services'], urgency: 'orange', contacts: ['@bill-help', '@power', '211'],
    keywords: ['shutoff', 'shut off', 'disconnect', 'cut off', 'can\'t pay the bill', 'can\'t pay my bill', 'corte de luz', 'cortar la luz', 'me van a cortar', 'no puedo pagar la factura', 'cắt điện', 'cắt nước', 'không trả được hóa đơn', '断电', '停电通知', '付不起账单', 'قطع الكهرباء', 'قطع الخدمة', 'لا أستطيع دفع الفاتورة'],
    steps: {
      en: ['Call the utility before the shutoff date. Ask for a payment plan or an extension.', 'Apply for bill help now. If anyone at home gets SNAP, Medicaid or SSI, say so.', 'If someone at home needs power for medical equipment, tell the utility. They may be able to delay the shutoff.'],
      es: ['Llame a la compañía antes de la fecha de corte. Pida un plan de pagos o una extensión.', 'Solicite ayuda con la factura ahora. Si alguien en casa recibe SNAP, Medicaid o SSI, dígalo.', 'Si alguien en casa necesita luz para equipo médico, dígaselo a la compañía. Pueden retrasar el corte.'],
    },
  },
  prescription: {
    needs: ['health'], urgency: 'orange', contacts: ['@health-coverage', '@clinic', '211'],
    keywords: ['prescription', 'medicine', 'medication', 'pills', 'no insurance', 'uninsured', 'receta', 'medicina', 'medicamento', 'sin seguro', 'thuốc', 'đơn thuốc', 'không có bảo hiểm', '处方', '药', '没有保险', 'وصفة', 'دواء', 'بدون تأمين', 'ليس لدي تأمين'],
    steps: {
      en: ['If you feel very sick, have chest pain or trouble breathing, call 911.', 'Call a clinic or your county health program today and say you are running out of medicine and have no insurance.', 'Ask the pharmacist about a cheaper generic or a short emergency supply.'],
      es: ['Si se siente muy mal, tiene dolor de pecho o le cuesta respirar, llame al 911.', 'Llame hoy a una clínica o al programa de salud de su condado y diga que se le acaba la medicina y no tiene seguro.', 'Pregunte en la farmacia por un genérico más barato o una cantidad pequeña de emergencia.'],
    },
  },
  creek_pollution: {
    needs: ['environment'], urgency: 'yellow', contacts: ['@pollution', '@city-services'],
    keywords: ['sheen', 'oily', 'dead fish', 'creek', 'chemical', 'pollution', 'dumping', 'mancha de aceite', 'peces muertos', 'arroyo', 'contaminación', 'químico', 'cá chết', 'váng dầu', 'ô nhiễm', '死鱼', '油污', '污染', 'أسماك ميتة', 'بقعة زيت', 'تلوث'],
    steps: {
      en: ['Do not touch the water and keep children and pets away.', 'Take photos or video from a safe distance. Note the time and place.', 'Report it to the state environmental agency and your city.'],
      es: ['No toque el agua y mantenga lejos a niños y mascotas.', 'Tome fotos o video desde lejos. Anote la hora y el lugar.', 'Repórtelo a la agencia ambiental del estado y a su ciudad.'],
    },
  },
  storm_drain: {
    needs: ['services', 'environment'], urgency: 'yellow', contacts: ['@city-services'],
    keywords: ['storm drain', 'drain blocked', 'blocked drain', 'flooded street', 'street flooding', 'flooding', 'drenaje tapado', 'drenaje', 'tapado', 'alcantarilla', 'calle inundada', 'inundación', 'cống bị tắc', 'ngập', '下水道堵塞', '街道积水', '洪水', 'تصريف مسدود', 'فيضان', 'الشارع غارق'],
    steps: {
      en: ['Don\'t walk or drive through water on the street. It can be deeper and faster than it looks.', 'Report the blocked drain to your city with the nearest cross streets.', 'If water starts coming into homes, call 911.'],
      es: ['No camine ni maneje por agua en la calle. Puede ser más profunda y rápida de lo que parece.', 'Reporte el drenaje tapado a su ciudad con las calles más cercanas.', 'Si el agua empieza a entrar a las casas, llame al 911.'],
    },
  },
  unsafe_structure: {
    needs: ['housing', 'environment'], urgency: 'yellow', contacts: ['@city-services', '@tenant-help', '@legal-aid'],
    keywords: ['cracked', 'stairs', 'collapse', 'unsafe', 'mold', 'repair', 'roof leak', ' hoa ', 'homeowners association', 'condo', 'grieta', 'escaleras', 'inseguro', 'moho', 'reparación', 'nứt', 'cầu thang', 'mốc', 'sửa chữa', '裂缝', '楼梯', '霉', '维修', 'تشقق', 'درج', 'عفن', 'إصلاح'],
    steps: {
      en: ['Keep people away from the damaged area. Put up a sign or tape if you can.', 'Take dated photos and tell the landlord, property manager or HOA in writing. Keep a copy.', 'If it could fall or hurt someone now, call 911. Otherwise report it to your city\'s code office.'],
      es: ['Mantenga a las personas lejos del área dañada. Ponga un letrero o cinta si puede.', 'Tome fotos con fecha y avise por escrito al dueño, administrador o HOA. Guarde una copia.', 'Si puede caerse o lastimar a alguien ahora, llame al 911. Si no, repórtelo a la oficina de código de su ciudad.'],
    },
  },
  pothole: {
    needs: ['services'], urgency: 'green', contacts: ['@city-services'],
    keywords: ['pothole', 'street damage', 'road damage', 'broken streetlight', 'trash', 'bache', 'hoyo en la calle', 'basura', 'ổ gà', 'đường hư', 'rác', '坑洞', '路面损坏', '垃圾', 'حفرة', 'الشارع متضرر', 'قمامة'],
    steps: {
      en: ['Note the exact spot: street name and nearest cross street or landmark.', 'Report it to your city. Ask for a request number so you can follow up.'],
      es: ['Anote el lugar exacto: nombre de la calle y la calle o punto de referencia más cercano.', 'Repórtelo a su ciudad. Pida un número de reporte para darle seguimiento.'],
    },
  },
  power_outage: {
    needs: ['services'], urgency: 'orange', contacts: ['@power', '@city-services'],
    keywords: ['power outage', 'no power', 'power is out', 'apagón', 'sin luz', 'mất điện', '停电', 'انقطاع الكهرباء'],
    steps: { en: ['Report the outage to your power company.', 'If someone depends on medical equipment, or it is very hot or cold, go somewhere with power and call 2-1-1 for cooling or warming centers.'], es: ['Reporte el apagón a su compañía de luz.', 'Si alguien depende de equipo médico o hace mucho calor o frío, vaya a un lugar con luz y llame al 2-1-1 para centros de enfriamiento o calefacción.'] },
  },
  water_problem: {
    needs: ['services'], urgency: 'orange', contacts: ['@water', '@city-services'],
    keywords: ['no water', 'water main', 'sewage', 'sewer backup', 'sin agua', 'aguas negras', 'drenaje desbordado', 'không có nước', 'nước thải', '没有水', '污水', 'لا يوجد ماء', 'مياه الصرف'],
    steps: { en: ['Report it to your water utility right away.', 'Keep away from sewage and wash hands well.'], es: ['Repórtelo de inmediato a su compañía de agua.', 'Aléjese de las aguas negras y lávese bien las manos.'] },
  },
  food: {
    needs: ['basics'], urgency: 'yellow', contacts: ['@food', '211'],
    keywords: ['food', 'hungry', 'groceries', 'pantry', 'snap', 'wic', 'comida', 'hambre', 'despensa', 'thức ăn', 'đói', 'thực phẩm', '食物', '饿', '食品', 'طعام', 'جوع'],
    steps: { en: ['For food today, use the food bank\'s ZIP code search or call 2-1-1.', 'Apply for SNAP for monthly help. Free help with the application is available.'], es: ['Para comida hoy, busque por código postal en el banco de comida o llame al 2-1-1.', 'Solicite SNAP para ayuda mensual. Hay ayuda gratis para llenar la solicitud.'] },
  },
  bills: {
    needs: ['basics', 'services'], urgency: 'yellow', contacts: ['@bill-help', '211'],
    keywords: ['electric bill', 'bill is too high', 'utility bill', 'water bill', 'phone bill', 'internet', 'factura', 'recibo de luz', 'hóa đơn', 'điện thoại', '电费', '账单', '水费', 'فاتورة'],
    steps: { en: ['Ask about bill discounts. If anyone at home gets SNAP, Medicaid or SSI, you may already qualify.', 'Call the utility to ask for a payment plan if you are behind.'], es: ['Pregunte por descuentos. Si alguien en casa recibe SNAP, Medicaid o SSI, puede que ya califique.', 'Llame a la compañía para pedir un plan de pagos si está atrasado.'] },
  },
  health_general: {
    needs: ['health'], urgency: 'yellow', contacts: ['@health-coverage', '@clinic', '211'],
    keywords: ['doctor', 'sick', 'clinic', 'dentist', 'dental', 'health', 'médico', 'enfermo', 'clínica', 'dentista', 'bác sĩ', 'bệnh', 'nha sĩ', '医生', '生病', '牙医', 'طبيب', 'مريض', 'أسنان'],
    steps: { en: ['For an emergency, call 911.', 'Call your county health program or a low-cost clinic and say you have no insurance.'], es: ['En una emergencia, llame al 911.', 'Llame al programa de salud de su condado o a una clínica de bajo costo y diga que no tiene seguro.'] },
  },
  legal_general: {
    needs: ['legal'], urgency: 'yellow', contacts: ['@legal-aid', '@immigration', '@legal-info'],
    keywords: ['lawyer', 'legal', 'immigration', 'court', 'abogado', 'inmigración', 'corte', 'luật sư', 'di trú', 'tòa', '律师', '移民', '法院', 'محامي', 'هجرة', 'محكمة'],
    steps: { en: ['Get help from a lawyer or accredited representative, not a "notario."', 'Bring every paper and notice you have.'], es: ['Busque ayuda de un abogado o representante acreditado, no de un "notario".', 'Lleve todos los papeles y avisos que tenga.'] },
  },
  work: {
    needs: ['work'], urgency: 'green', contacts: ['@jobs', '@english'],
    keywords: ['job', ' work ', 'need work', 'english class', 'learn english', 'trabajo', 'empleo', 'clases de inglés', 'việc làm', 'học tiếng anh', '工作', '学英语', 'عمل', 'وظيفة', 'تعلم الإنجليزية'],
    steps: { en: ['Free job help and English classes are listed below.'], es: ['Abajo hay ayuda gratis para buscar trabajo y clases de inglés.'] },
  },
  transit: {
    needs: ['basics'], urgency: 'green', contacts: ['@transit'],
    keywords: [' bus ', 'bus fare', 'fare', 'autobús', 'xe buýt', '公交', 'حافلة'],
    steps: { en: ['Ask about reduced bus fares. Kids 18 and under ride CapMetro free.'], es: ['Pregunte por pasajes reducidos. Los menores de 18 viajan gratis en CapMetro.'] },
  },
  general: {
    needs: ['basics'], urgency: 'green', contacts: ['211'],
    keywords: [],
    steps: { en: ['Call 2-1-1. A trained specialist can find help near you, in your language.'], es: ['Llame al 2-1-1. Un especialista puede encontrar ayuda cerca de usted, en su idioma.'] },
  },
};

const higher = (a, b) => (URGENCY_ORDER.indexOf(a) >= URGENCY_ORDER.indexOf(b) ? a : b);

// Score every issue by matched keyword length. Returns the best issue plus any
// other matched issues (a report can fall into several categories).
export function classifyByRules(text) {
  // Pad with spaces and drop punctuation so short keywords like " bus " match whole words.
  const t = ' ' + String(text || '').toLowerCase().replace(/[.,!?;:()"“”¿¡。，！？،]/g, ' ') + ' ';
  const scored = Object.entries(ISSUES)
    .map(([id, def]) => ({ id, score: def.keywords.filter((k) => t.includes(k)).reduce((n, k) => n + k.length, 0) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  // Any red match wins outright: safety first.
  const red = scored.find((x) => ISSUES[x.id].urgency === 'red');
  const primary = red?.id || scored[0]?.id || 'general';
  const related = scored.map((x) => x.id).filter((id) => id !== primary).slice(0, 2);
  const needs = [...new Set([primary, ...related].flatMap((id) => ISSUES[id].needs))];
  const urgency = [primary, ...related].map((id) => ISSUES[id].urgency).reduce(higher, 'green');
  return { issue: primary, related, needs, urgency };
}

// Merge an AI classification with the rules. The rules can only raise urgency.
export function mergeClassification(rules, ai) {
  if (!ai || !ISSUES[ai.issue]) return rules;
  const issue = ISSUES[rules.issue].urgency === 'red' ? rules.issue : ai.issue;
  const needs = [...new Set([...(ai.needs || []).filter((n) => NEEDS.includes(n)), ...ISSUES[issue].needs])];
  const aiUrg = URGENCY_ORDER.includes(ai.urgency) ? ai.urgency : 'green';
  const urgency = [rules.urgency, aiUrg, ISSUES[issue].urgency].reduce(higher, 'green');
  const related = [...new Set([...(rules.related || []), rules.issue].filter((id) => id !== issue))].slice(0, 2);
  return { issue, related, needs, urgency };
}

export function stepsFor(issueId, lang) {
  const s = ISSUES[issueId]?.steps || ISSUES.general.steps;
  if (s[lang]) return { steps: s[lang], lang, fallback: false };
  return { steps: s.en, lang: 'en', fallback: true };
}

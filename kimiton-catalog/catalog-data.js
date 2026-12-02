/* Product content lives here so catalog text can be updated without editing the layout. */
window.KIMITON_CATALOG = {
  categories: [
    {
      id: 'kettles', en: 'Electric Kettles', ar: 'غلايات كهربائية',
      note: 'Color / finish grouping is provisional · تجميع الألوان والتشطيبات مؤقت لحين التأكيد',
      products: [
        {
          code: 'KESS5401-GS',
          images: [{ src: 'assets/kettle-steel.png', alt: 'Stainless steel Kimiton kettle', color: 'Silver · فضي', swatch: '#aeb8bc' }],
          nameEn: 'Electric Kettle', nameAr: 'غلاية كهربائية', subtitle: 'Stainless steel · ستانلس ستيل',
          specs: [
            ['Capacity · السعة', '1.7 L'],
            ['Power · الطاقة', '1850–2200 W'],
            ['Key features · المميزات', 'STRIX control, 360° base, water gauge, auto shut-off · تحكم STRIX، قاعدة 360°، مؤشر ماء، إيقاف تلقائي'],
            ['Voltage · الجهد', '220–240 V, 50–60 Hz']
          ]
        },
        {
          code: 'KEG5809-GS',
          images: [{ src: 'assets/kettle-glass.png', alt: 'Glass Kimiton kettle', color: 'Glass / black · زجاج / أسود', swatch: 'linear-gradient(135deg,#dceff0 52%,#20282a 52%)' }],
          nameEn: 'Electric Glass Kettle', nameAr: 'غلاية زجاج', subtitle: 'Clear glass & stainless steel · زجاج شفاف وستانلس ستيل',
          specs: [
            ['Capacity · السعة', '1.7 L'],
            ['Power · الطاقة', '1850–2200 W'],
            ['Key features · المميزات', 'Blue LED ring, boil-dry protection, hidden element, 360° base, auto shut-off · حلقة LED زرقاء، حماية من التشغيل الجاف، عنصر تسخين مخفي، قاعدة 360°، إيقاف تلقائي']
          ]
        },
        {
          code: 'KE01320-GS',
          images: [{ src: 'assets/kettle-black.png', alt: 'Black Kimiton kettle', color: 'Black · أسود', swatch: '#17191b' }],
          nameEn: 'Electric Kettle', nameAr: 'غلاية كهربائية', subtitle: 'Black, high-grade plastic · أسود، بلاستيك عالي الجودة',
          specs: [
            ['Capacity · السعة', '1.7 L'],
            ['Power · الطاقة', '1850–2200 W'],
            ['Key features · المميزات', '360° swivel base, auto shut-off, removable washable filter · قاعدة دوارة 360°، إيقاف تلقائي، فلتر قابل للإزالة والغسل'],
            ['Voltage · الجهد', '220–240 V']
          ]
        }
      ]
    },
    {
      id: 'blender', en: 'Blender', ar: 'خلاط كهربائي', products: [
        {
          code: 'BLT0002GA-N',
          images: [{ src: 'assets/blender.png', alt: 'Kimiton countertop blender', color: 'Black / clear · أسود / شفاف', swatch: 'linear-gradient(135deg,#e6f0ed 52%,#17191b 52%)' }],
          nameEn: 'Electric Blender', nameAr: 'خلاط كهربائي',
          specs: [
            ['Power · الطاقة', '500 W'],
            ['Jar · الوعاء', '1.5 L, dishwasher-safe · سعة 1.5 لتر، قابل للغسل بغسالة الأطباق'],
            ['Controls · التحكم', '2 speeds + Pulse · سرعتان + نبض'],
            ['Other · أخرى', 'Stainless steel blade, anti-slip feet, safety lock · شفرة ستانلس ستيل، قواعد مانعة للانزلاق، قفل أمان']
          ]
        }
      ]
    },
    {
      id: 'iron', en: 'Electric Iron', ar: 'مكواة كهربائية',
      note: 'Color variants grouped provisionally · الألوان مجمعة مؤقتًا', products: [
        {
          code: 'ECI1009-GS',
          images: [
            { src: 'assets/iron-green.png', alt: 'Green Kimiton iron', color: 'Green · أخضر', swatch: '#087b63' },
            { src: 'assets/iron-magenta.png', alt: 'Magenta Kimiton iron', color: 'Magenta · فوشيا', swatch: '#c51c69' }
          ],
          nameEn: 'Steam Iron', nameAr: 'مكواة بخار',
          specs: [
            ['Functions · الوظائف', 'Dry, spray, steam, vertical steam · كي جاف، رش، بخار، بخار عمودي'],
            ['Water tank · خزان المياه', '220 ml'],
            ['Power · الطاقة', '1180–1400 W'],
            ['Power cord · سلك الطاقة', '1.9 m VDE · بطول 1.9 متر'],
            ['Voltage · الجهد', '220–240 V, 50–60 Hz']
          ]
        }
      ]
    },
    {
      id: 'handblender', en: 'Hand Blender', ar: 'خلاط يدوي', products: [
        {
          code: 'HB6418-GS',
          images: [{ src: 'assets/hand-blender-accessories.png', alt: 'Hand blender set with chopper or grinder attachment', color: 'Black / stainless · أسود / ستانلس', swatch: 'linear-gradient(135deg,#202629 52%,#aeb8bc 52%)' }],
          nameEn: 'Hand Blender Set', nameAr: 'طقم خلاط يدوي', subtitle: 'Includes chopper/grinder attachment · يشمل ملحق الفرم/الطحن',
          specs: [
            ['Power · الطاقة', '1000 W'],
            ['Body / shaft · الهيكل / الذراع', 'Plastic body, stainless steel touchpoints and dual mixing shaft · هيكل بلاستيكي ولمسات وذراع خلط مزدوج من الستانلس ستيل'],
            ['Controls · التحكم', '2 speeds + variable control · سرعتان مع تحكم متغير'],
            ['Attachments · الملحقات', '500 ml chopper bowl, whisk, measuring cup · وعاء فرم 500 مل، مضرب، كوب قياس'],
            ['Voltage · الجهد', '220–240 V, 50–60 Hz']
          ]
        }
      ]
    },
    {
      id: 'mixer', en: 'Hand Mixer', ar: 'مضرب يدوي',
      note: 'Color variants grouped provisionally · الألوان مجمعة مؤقتًا', products: [
        {
          code: 'HM9109KA-CB',
          images: [
            { src: 'assets/mixer-charcoal.png', alt: 'Charcoal Kimiton hand mixer', color: 'Charcoal · فحمي', swatch: '#363a3d' },
            { src: 'assets/mixer-white.png', alt: 'White Kimiton hand mixer', color: 'White · أبيض', swatch: '#ffffff' }
          ],
          nameEn: 'Hand Mixer', nameAr: 'مضرب بيض يدوي',
          specs: [
            ['Power · الطاقة', '300 W'],
            ['Speeds · السرعات', '5 speeds + Turbo · 5 سرعات + توربو'],
            ['Attachments · الملحقات', 'Beaters + dough hooks · مضارب + خطافات للعجين'],
            ['Voltage · الجهد', '220–240 V AC'],
            ['Frequency · التردد', '50 Hz']
          ]
        }
      ]
    }
  ]
};

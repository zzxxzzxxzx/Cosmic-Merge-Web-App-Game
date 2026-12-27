/* ==========================================
   COSMIC MERGE v3.0 — DATA, COSMETICS & I18N
   ========================================== */
window.CM_DATA = (() => {
  'use strict';

  const TIERS = [
    { name: 'อุกกาบาต', nameEn: 'Meteor', fruit: 'เชอร์รี', r: 16, score: 10, c1: '#cbd5e1', c2: '#64748b', fc1: '#fda4af', fc2: '#be123c', nc: '#22d3ee', glow: 'rgba(148,163,184,0.35)', type: 'rock' },
    { name: 'ดวงจันทร์', nameEn: 'Moon', fruit: 'สตรอว์เบอร์รี', r: 22, score: 25, c1: '#f1f5f9', c2: '#94a3b8', fc1: '#fb7185', fc2: '#e11d48', nc: '#38bdf8', glow: 'rgba(226,232,240,0.4)', type: 'moon' },
    { name: 'ดาวพุธ', nameEn: 'Mercury', fruit: 'องุ่น', r: 29, score: 50, c1: '#fde68a', c2: '#d97706', fc1: '#d8b4fe', fc2: '#7e22ce', nc: '#a855f7', glow: 'rgba(251,191,36,0.4)', type: 'crater' },
    { name: 'ดาวอังคาร', nameEn: 'Mars', fruit: 'ส้มแมนดาริน', r: 36, score: 100, c1: '#fda4af', c2: '#e11d48', fc1: '#fed7aa', fc2: '#ea580c', nc: '#f43f5e', glow: 'rgba(244,63,94,0.45)', type: 'mars' },
    { name: 'โลก', nameEn: 'Earth', fruit: 'แอปเปิล', r: 44, score: 180, c1: '#38bdf8', c2: '#1d4ed8', fc1: '#fca5a5', fc2: '#dc2626', nc: '#34d399', glow: 'rgba(56,189,248,0.5)', type: 'earth' },
    { name: 'ดาวเนปจูน', nameEn: 'Neptune', fruit: 'ลูกแพร์', r: 53, score: 300, c1: '#67e8f9', c2: '#4338ca', fc1: '#fef08a', fc2: '#65a30d', nc: '#818cf8', glow: 'rgba(99,102,241,0.55)', type: 'ice' },
    { name: 'ดาวเสาร์', nameEn: 'Saturn', fruit: 'ลูกพีช', r: 62, score: 480, c1: '#fef08a', c2: '#ca8a04', fc1: '#fbcfe8', fc2: '#ec4899', nc: '#facc15', glow: 'rgba(250,204,21,0.5)', type: 'saturn' },
    { name: 'ดาวพฤหัส', nameEn: 'Jupiter', fruit: 'สับปะรด', r: 73, score: 720, c1: '#fed7aa', c2: '#c2410c', fc1: '#fde047', fc2: '#ca8a04', nc: '#fb923c', glow: 'rgba(249,115,22,0.55)', type: 'jupiter' },
    { name: 'ดวงอาทิตย์', nameEn: 'Sun', fruit: 'เมลอน', r: 85, score: 1200, c1: '#fef9c3', c2: '#f59e0b', fc1: '#bef264', fc2: '#16a34a', nc: '#fbbf24', glow: 'rgba(251,191,36,0.75)', type: 'sun' },
    { name: 'ซูเปอร์โนวา', nameEn: 'Supernova', fruit: 'แตงโมยักษ์', r: 98, score: 2500, c1: '#ffffff', c2: '#d946ef', fc1: '#4ade80', fc2: '#15803d', nc: '#e879f9', glow: 'rgba(217,70,239,0.85)', type: 'supernova' }
  ];

  const SKINS = [
    { id: 'cosmic', icon: '🌌', name: 'จักรวาลเดิม', nameEn: 'Classic Cosmic', desc: 'ดาวเคราะห์เรืองแสงพร้อมหน้าตาน่ารัก', descEn: 'Glowing planets with cute faces', cost: 0 },
    { id: 'neon', icon: '⚡', name: 'นีออนไซเบอร์พังก์', nameEn: 'Cyberpunk Neon', desc: 'โครงข่ายเลเซอร์นีออนเรืองแสงสุดล้ำ', descEn: 'Laser wireframe neon cores', cost: 0 },
    { id: 'pixel', icon: '👾', name: 'พิกเซล 8-Bit', nameEn: '8-Bit Pixel', desc: 'สไตล์เกมอาเขตเรโทรทรงบล็อกพิกเซล', descEn: 'Retro arcade pixel orbs', cost: 0 },
    { id: 'fruit', icon: '🍉', name: 'ผลไม้สายหวาน', nameEn: 'Sweet Fruits', desc: 'เปลี่ยนดาวเป็นผลไม้สไตล์ Suika สุดน่ากิน!', descEn: 'Juicy Suika-style fruit set!', cost: 0 },
    { id: 'crystal', icon: '💎', name: 'คริสตัลอัญมณี', nameEn: 'Crystal Gems', desc: 'เหลี่ยมเพชรและอัญมณีเจียระไนเปล่งประกาย', descEn: 'Faceted radiant gemstones', cost: 0 },
    { id: 'cat', icon: '🐱', name: 'น้องเหมียวอวกาศ', nameEn: 'Space Kitties', desc: 'แก๊งแมวกลมหูตั้งสุดป่วนกลิ้งไปมา!', descEn: 'Chubby rolling space cats!', cost: 0 },
    { id: 'sushi', icon: '🍱', name: 'ซูชิ & อาหารญี่ปุ่น', nameEn: 'Sushi Bar', desc: 'ข้าวปั้น แซลมอน ทาโกะยากิ ยันราเม็งยักษ์', descEn: 'Onigiri, salmon, takoyaki & ramen', cost: 0 },
    { id: 'slime', icon: '🫧', name: 'เจลลี่สไลม์', nameEn: 'Jelly Slime', desc: 'เยลลี่เด้งดึ๋งใสเงาพร้อมฟองอากาศด้านใน', descEn: 'Glossy bouncy jelly slimes', cost: 0 },
    { id: 'dessert', icon: '🍰', name: 'ขนมหวานเบเกอรี่', nameEn: 'Sweet Bakery', desc: 'มาการอง โดนัท คัพเค้ก ยันเค้กจักรวาล!', descEn: 'Macarons, donuts, cupcakes & cosmic cake!', cost: 150 },
    { id: 'dragon', icon: '🐉', name: 'มังกรธาตุจักรวาล', nameEn: 'Elemental Dragons', desc: 'ไข่มังกร เกล็ดเพลิง สายฟ้า และมังกรบรรพกาล', descEn: 'Dragon eggs, fire scales & elder dragon', cost: 220 },
    { id: 'frost', icon: '❄️', name: 'วินเทอร์ฮอลิเดย์', nameEn: 'Winter Holiday', desc: 'ลูกบอลน้ำแข็ง เกล็ดหิมะ และของขวัญปีใหม่ (สกินเทศกาล)', descEn: 'Snowballs, snowflakes & festive gifts (seasonal)', cost: 120 }
  ];

  const SKIN_EXTRA = {
    neon: {
      unit: 'คอร์', unitEn: 'cores',
      names: ['ไมโครชิป', 'นาโนคอร์', 'เลเซอร์บิต', 'ไซเบอร์ดิสก์', 'พลาสมาเซลล์', 'โฮโลแกรม', 'ควอนตัมคอร์', 'เมกะเซิร์ฟเวอร์', 'นิวรอลซิงก์', 'ไซเบอร์โนวา'],
      namesEn: ['Microchip', 'Nano Core', 'Laser Bit', 'Cyber Disk', 'Plasma Cell', 'Hologram', 'Quantum Core', 'Mega Server', 'Neural Sync', 'Cyber Nova']
    },
    pixel: {
      unit: 'ชิ้น', unitEn: 'bits',
      names: ['บิตจิ๋ว', 'บล็อก 8-Bit', 'เหรียญอาเขต', 'เห็ดพาวเวอร์', 'สไลม์พิกเซล', 'อัศวินพิกเซล', 'มังกร 8-Bit', 'บอสอาเขต', 'คริสตัลเกม', 'ราชา 8-Bit'],
      namesEn: ['Tiny Bit', '8-Bit Block', 'Arcade Coin', 'Power Shroom', 'Pixel Slime', 'Pixel Knight', '8-Bit Dragon', 'Arcade Boss', 'Game Crystal', '8-Bit King']
    },
    fruit: {
      unit: 'ลูก', unitEn: 'fruits',
      names: ['เชอร์รี', 'สตรอว์เบอร์รี', 'องุ่น', 'ส้มแมนดาริน', 'แอปเปิล', 'ลูกแพร์', 'ลูกพีช', 'สับปะรด', 'เมลอน', 'แตงโมยักษ์'],
      namesEn: ['Cherry', 'Strawberry', 'Grape', 'Mandarin', 'Apple', 'Pear', 'Peach', 'Pineapple', 'Melon', 'Watermelon']
    },
    crystal: {
      unit: 'เม็ด', unitEn: 'gems',
      names: ['ควอตซ์', 'บุษราคัม', 'อเมทิสต์', 'โกเมน', 'ไพลิน', 'อความารีน', 'โทแพซ', 'ทับทิม', 'มรกต', 'เพชรจักรวาล'],
      namesEn: ['Quartz', 'Citrine', 'Amethyst', 'Garnet', 'Sapphire', 'Aquamarine', 'Topaz', 'Ruby', 'Emerald', 'Star Diamond'],
      pal: [['#e2e8f0','#94a3b8'], ['#fef08a','#eab308'], ['#e9d5ff','#9333ea'], ['#fda4af','#be123c'], ['#93c5fd','#1d4ed8'], ['#a5f3fc','#0891b2'], ['#fed7aa','#ea580c'], ['#fb7185','#9f1239'], ['#86efac','#15803d'], ['#ffffff','#38bdf8']]
    },
    cat: {
      unit: 'ตัว', unitEn: 'cats',
      names: ['ลูกแมวเทา', 'เหมียวหิมะ', 'เหมียวส้ม', 'เหมียวสามสี', 'เหมียวบลู', 'วิเชียรมาศ', 'เหมียวทอง', 'เหมียวเสือ', 'เหมียวสิงโต', 'ราชาแมวอวกาศ'],
      namesEn: ['Gray Kitten', 'Snow Cat', 'Ginger Cat', 'Calico Cat', 'Blue Cat', 'Siamese', 'Gold Cat', 'Tiger Cat', 'Lion Cat', 'Cosmic Cat King'],
      pal: [['#cbd5e1','#64748b'], ['#ffffff','#cbd5e1'], ['#fdba74','#ea580c'], ['#fef3c7','#d97706'], ['#93c5fd','#3b82f6'], ['#f5f5f4','#78716c'], ['#fde047','#ca8a04'], ['#fb923c','#9a3412'], ['#fcd34d','#b45309'], ['#f0abfc','#7e22ce']]
    },
    sushi: {
      unit: 'จาน', unitEn: 'dishes',
      names: ['ไข่ม้วน', 'โอนิกิริ', 'มากิแตงกวา', 'แซลมอน', 'เทมปุระ', 'ดังโงะ', 'ทาโกะยากิ', 'ปลาไหลย่าง', 'เบนโตะ', 'ราเม็งยักษ์'],
      namesEn: ['Tamago', 'Onigiri', 'Kappa Maki', 'Salmon', 'Tempura', 'Dango', 'Takoyaki', 'Unagi', 'Bento', 'Giant Ramen'],
      pal: [['#fef08a','#eab308'], ['#f8fafc','#cbd5e1'], ['#86efac','#16a34a'], ['#fca5a5','#f97316'], ['#fde68a','#d97706'], ['#fbcfe8','#ec4899'], ['#fdba74','#9a3412'], ['#d97706','#78350f'], ['#fca5a5','#b91c1c'], ['#fde047','#c2410c']]
    },
    slime: {
      unit: 'ก้อน', unitEn: 'slimes',
      names: ['เยลลี่มิ้นต์', 'บลูเบอร์รี', 'เยลลี่องุ่น', 'สตรอว์เบอร์รี', 'เยลลี่ส้ม', 'เยลลี่มะนาว', 'เยลลี่พีช', 'เยลลี่กีวี', 'เยลลี่ทองคำ', 'ราชาสไลม์'],
      namesEn: ['Mint Jelly', 'Blueberry', 'Grape Jelly', 'Berry Jelly', 'Orange Jelly', 'Lime Jelly', 'Peach Jelly', 'Kiwi Jelly', 'Gold Jelly', 'King Slime'],
      pal: [['#99f6e4','#14b8a6'], ['#93c5fd','#2563eb'], ['#d8b4fe','#9333ea'], ['#fda4af','#e11d48'], ['#fed7aa','#f97316'], ['#d9f99d','#65a30d'], ['#fbcfe8','#db2777'], ['#86efac','#16a34a'], ['#fef08a','#d97706'], ['#e879f9','#06b6d4']]
    },
    dessert: {
      unit: 'ชิ้น', unitEn: 'treats',
      names: ['มาการองมิ้นต์', 'โมจิสตรอว์', 'คุกกี้ช็อก', 'โดนัทชมพู', 'คัพเค้กวนิลา', 'ทาร์ตมะนาว', 'ครัวซองต์', 'ชีสเค้ก', 'เค้กเบอร์รี', 'เค้กจักรวาล'],
      namesEn: ['Mint Macaron', 'Berry Mochi', 'Choco Cookie', 'Pink Donut', 'Cupcake', 'Lemon Tart', 'Croissant', 'Cheesecake', 'Berry Cake', 'Cosmic Cake'],
      pal: [['#a7f3d0','#10b981'], ['#fecdd3','#f43f5e'], ['#d6d3d1','#78350f'], ['#fbcfe8','#ec4899'], ['#fef3c7','#f59e0b'], ['#fef08a','#ca8a04'], ['#fdba74','#c2410c'], ['#fde68a','#d97706'], ['#f9a8d4','#be185d'], ['#f5d0fe','#7e22ce']]
    },
    dragon: {
      unit: 'ตน', unitEn: 'dragons',
      names: ['ไข่มังกร', 'ลูกมังกรดิน', 'มังกรวารี', 'มังกรวายุ', 'มังกรพฤกษา', 'มังกรเพลิง', 'มังกรสายฟ้า', 'มังกรเหมันต์', 'มังกรสุริยัน', 'มังกรบรรพกาล'],
      namesEn: ['Dragon Egg', 'Terra Wyrm', 'Aqua Drake', 'Gale Drake', 'Flora Wyrm', 'Pyro Dragon', 'Storm Dragon', 'Frost Dragon', 'Solar Dragon', 'Elder Dragon'],
      pal: [['#f5f5f4','#78716c'], ['#d6b48c','#92400e'], ['#7dd3fc','#0369a1'], ['#bae6fd','#0891b2'], ['#86efac','#15803d'], ['#fdba74','#dc2626'], ['#fde047','#4f46e5'], ['#e0f2fe','#0284c7'], ['#fef08a','#ea580c'], ['#f0abfc','#4c1d95']]
    }
  };

  SKIN_EXTRA.frost = {
    unit: 'ชิ้น', unitEn: 'treats',
    names: ['ก้อนหิมะ', 'ลูกบอลน้ำแข็ง', 'ถุงเท้าคริสต์มาส', 'ลูกบอลประดับ', 'ขนมปังขิง', 'ต้นสนหิมะ', 'กล่องของขวัญ', 'มนุษย์หิมะ', 'กวางเรนเดียร์', 'ดาวยอดต้นคริสต์มาส'],
    namesEn: ['Snowdrop', 'Ice Ball', 'Xmas Sock', 'Bauble', 'Gingerbread', 'Snowy Pine', 'Gift Box', 'Snowman', 'Reindeer', 'Tree-Top Star'],
    pal: [['#f8fafc','#bae6fd'], ['#e0f2fe','#38bdf8'], ['#fecaca','#dc2626'], ['#fca5a5','#b91c1c'], ['#fdba74','#92400e'], ['#bbf7d0','#15803d'], ['#fde68a','#dc2626'], ['#ffffff','#94a3b8'], ['#d6b48c','#78350f'], ['#fef08a','#f59e0b']]
  };

  const SKIN_SUBTITLES = {
    cosmic: { th: 'รวมดาวจักรวาล', en: 'Cosmic Merge Puzzle' },
    neon: { th: 'นีออนไซเบอร์พังก์', en: 'Cyberpunk Neon' },
    pixel: { th: 'พิกเซลอาเขต 8-Bit', en: '8-Bit Pixel Arcade' },
    fruit: { th: 'รวมผลไม้สายหวาน', en: 'Sweet Fruit Merge' },
    crystal: { th: 'รวมคริสตัลอัญมณี', en: 'Crystal Gem Merge' },
    cat: { th: 'รวมแก๊งเหมียวอวกาศ', en: 'Space Kitty Merge' },
    sushi: { th: 'รวมซูชิ & อาหารญี่ปุ่น', en: 'Sushi Bar Merge' },
    slime: { th: 'รวมเจลลี่สไลม์', en: 'Jelly Slime Merge' },
    dessert: { th: 'รวมขนมหวานเบเกอรี่', en: 'Sweet Bakery Merge' },
    dragon: { th: 'รวมมังกรธาตุจักรวาล', en: 'Elemental Dragon Merge' },
    frost: { th: 'รวมของขวัญวินเทอร์', en: 'Winter Holiday Merge' }
  };

  const ARENA_THEMES = [
    { id: 'nebula', icon: '🌌', name: 'เนบิวลาคลาสสิก', nameEn: 'Classic Nebula', desc: 'อวกาศดาวระยิบดั้งเดิม', descEn: 'Original starry space backdrop', cost: 0 },
    { id: 'aurora', icon: '🌿', name: 'แสงเหนือออโรรา', nameEn: 'Northern Aurora', desc: 'ม่านแสงสีเขียวอมฟ้าพริ้วไหว', descEn: 'Flowing emerald & teal aurora curtains', cost: 80 },
    { id: 'cybergrid', icon: '🕹️', name: 'กริดไซเบอร์พังก์', nameEn: 'Cyber Synthgrid', desc: 'ตารางนีออนแนวเรโทรเวฟ', descEn: 'Retro synthwave neon grid', cost: 120 },
    { id: 'voidgold', icon: '👑', name: 'วิหารทองดารา', nameEn: 'Astral Gold', desc: 'วงแหวนดาราศาสตร์ทองคำสุดหรู', descEn: 'Royal indigo & golden star rings', cost: 180 }
  ];

  const MERGE_FX = [
    { id: 'classic', icon: '✨', name: 'มาตรฐาน', nameEn: 'Classic Burst', desc: 'ประกายอนุภาคและวงคลื่นคลาสสิก', descEn: 'Clean sparks and shockwave', cost: 0 },
    { id: 'starburst', icon: '🌟', name: 'ดาวประกายทอง', nameEn: 'Gold Starburst', desc: 'แฉกดาวสีทองกระจายเมื่อรวมร่าง', descEn: 'Golden 4-point star sparkles', cost: 90 },
    { id: 'prism', icon: '🌈', name: 'ปริซึมสายรุ้ง', nameEn: 'Rainbow Prism', desc: 'วงคลื่นหลายสีระเบิดซ้อนกัน', descEn: 'Multi-ring rainbow shockwaves', cost: 150 }
  ];

  const GAME_MODES = {
    classic: { name: 'ปกติ', nameEn: 'Classic', icon: '🌌', desc: 'บอส 4 สาย LV.3+', descEn: '4 Bosses LV.3+' },
    daily: { name: 'รายวัน', nameEn: 'Daily', icon: '📅', desc: 'ชุดดาววันนี้', descEn: 'Same daily seed' },
    time_attack: { name: 'จับเวลา', nameEn: '3 Min', icon: '⏱️', desc: 'แข่ง 3 นาที', descEn: 'Score rush' },
    gravity_flip: { name: 'สลับขั้ว', nameEn: 'Flip', icon: '🧲', desc: 'แรงโน้มถ่วงพลิก', descEn: 'Tilting gravity' },
    zen: { name: 'เซนชิลๆ', nameEn: 'Zen', icon: '🧘', desc: 'ไร้บอส ไร้พายุ', descEn: 'No hazards' },
    boss_rush: { name: 'บอสรัช', nameEn: 'Boss Rush', icon: '🔥', desc: 'สู้บอสต่อเนื่อง', descEn: 'Non-stop bosses' },
    meteor: { name: 'ฝนดาวตก', nameEn: 'Meteor Storm', icon: '☄️', desc: 'หินล็อกถล่มถี่ๆ', descEn: 'Rocks rain down' },
    lucky: { name: 'ดาวนำโชค', nameEn: 'Lucky Stars', icon: '🍀', desc: 'ดาวพิเศษเพียบ', descEn: 'More special orbs' },
    challenge: { name: 'ท้าดวลเพื่อน', nameEn: 'Challenge', icon: '⚔️', desc: 'ลำดับดาวชุดเดียวกับเพื่อน', descEn: 'Shared friend seed' }
  };

  const BOSS_TYPES = [
    { id: 'gravity', icon: '🌀', name: 'บอสหลุมดำ', nameEn: 'Black Hole', c1: '#581c87', c2: '#a855f7', accent: '#38bdf8', speed: 52, hint: 'ดึงแรงโน้มถ่วงขึ้น!', hintEn: 'Lifts gravity up!' },
    { id: 'aegis', icon: '💎', name: 'บอสคริสตัลเกราะ', nameEn: 'Crystal Aegis', c1: '#0e7490', c2: '#22d3ee', accent: '#bae6fd', speed: 46, shield: 2, hint: 'เลเซอร์/คอมโบเจาะเกราะ!', hintEn: 'Laser/combo breaks shield!' },
    { id: 'summoner', icon: '☄️', name: 'จอมเวทอุกกาบาต', nameEn: 'Meteor Mage', c1: '#7c2d12', c2: '#f97316', accent: '#fde047', speed: 56, hint: 'เสกหินล็อกเป็นระยะ!', hintEn: 'Summons locked rocks!' },
    { id: 'quantum', icon: '⚡', name: 'บอสควอนตัม', nameEn: 'Quantum Boss', c1: '#701a75', c2: '#f43f5e', accent: '#fde047', speed: 82, hint: 'เร็วและวาร์ปได้!', hintEn: 'Fast teleporting!' },
    { id: 'frost', icon: '🧊', name: 'จอมราชันน้ำแข็ง', nameEn: 'Frost Warden', c1: '#0c4a6e', c2: '#7dd3fc', accent: '#f0f9ff', speed: 48, shield: 1, hint: 'แช่แข็งการหยอดชั่วขณะ!', hintEn: 'Freezes your drops briefly!' }
  ];

  const UPGRADES = [
    { id: 'startEnergy', icon: '⚡', name: 'พลังงานเริ่มต้น', nameEn: 'Start Energy', max: 3, costs: [40, 90, 160],
      desc: (lv, lang) => lang === 'en' ? `Start with ${50 + lv * 15}% energy (+15%/lv)` : `เริ่มเกมด้วยพลังงาน ${50 + lv * 15}% (+15%/ขั้น)` },
    { id: 'bossDamage', icon: '⚔️', name: 'พลังปราบบอส', nameEn: 'Boss Slayer', max: 3, costs: [50, 110, 190],
      desc: (lv, lang) => lang === 'en' ? `Laser/Bomb/Ult hit bosses harder (+${lv})` : `เลเซอร์/ระเบิด/อัลติ โจมตีบอสแรงขึ้น (+${lv} ขั้น)` },
    { id: 'specialLuck', icon: '🌈', name: 'โชคดาวพิเศษ', nameEn: 'Special Luck', max: 3, costs: [60, 130, 220],
      desc: (lv, lang) => lang === 'en' ? `More Wildcard/Bomb/Magnet orbs (+${(lv * 1.5).toFixed(1)}%)` : `เพิ่มโอกาสดาวสายรุ้ง/ระเบิด/แม่เหล็ก (+${(lv * 1.5).toFixed(1)}%)` },
    { id: 'feverExtend', icon: '🔥', name: 'ยืดเวลา Fever', nameEn: 'Fever Extend', max: 3, costs: [50, 110, 190],
      desc: (lv, lang) => lang === 'en' ? `Extend Cosmic Fever by +${lv * 2}s` : `ขยายเวลา Cosmic Fever +${lv * 2} วินาที` }
  ];

  const ACHIEVEMENTS = [
    { id: 'first_earth', icon: '🌍', title: 'ผู้พิทักษ์โลก', titleEn: 'Earth Guardian', desc: 'สร้างดาวระดับ 5 ได้สำเร็จครั้งแรก', descEn: 'Create a Tier 5 planet' },
    { id: 'saturn_ring', icon: '🪐', title: 'ราชาแห่งวงแหวน', titleEn: 'Lord of the Rings', desc: 'สร้างดาวระดับ 7 ได้สำเร็จ', descEn: 'Create a Tier 7 planet' },
    { id: 'sun_born', icon: '☀️', title: 'กำเนิดดวงอาทิตย์', titleEn: 'Birth of a Sun', desc: 'สร้างดาวระดับ 9 ได้สำเร็จ', descEn: 'Create a Tier 9 planet' },
    { id: 'supernova', icon: '✨', title: 'จักรวาลระเบิด', titleEn: 'Cosmic Burst', desc: 'สร้างดาวระดับสูงสุด (ระดับ 10)', descEn: 'Create a Tier 10 Supernova' },
    { id: 'combo_fever', icon: '🔥', title: 'คอมโบสายฟ้า', titleEn: 'Lightning Combo', desc: 'เข้าสู่โหมด Cosmic Fever (คอมโบ x4)', descEn: 'Trigger Cosmic Fever (x4 combo)' },
    { id: 'boss_slayer', icon: '👾', title: 'ผู้พิชิตบอสอวกาศ', titleEn: 'Boss Slayer', desc: 'ปราบบอสอวกาศได้สำเร็จ', descEn: 'Defeat any Cosmic Boss' },
    { id: 'boss_rush_3', icon: '🔥', title: 'นักล่าบอสรัช', titleEn: 'Boss Rush Ace', desc: 'ปราบบอสครบ 3 ตัวในโหมดบอสรัช', descEn: 'Defeat 3 bosses in Boss Rush' },
    { id: 'daily_hero', icon: '📅', title: 'นักรบประจำวัน', titleEn: 'Daily Hero', desc: 'ทำคะแนนเกิน 1,500 ในโหมดรายวัน', descEn: 'Score 1,500+ in Daily mode' },
    { id: 'mission_5', icon: '🎯', title: 'นักล่าภารกิจ', titleEn: 'Mission Hunter', desc: 'ทำภารกิจท้าทายสำเร็จสะสมครบ 5 ครั้ง', descEn: 'Complete 5 missions total' },
    { id: 'ult_master', icon: '🌌', title: 'พลังแห่งเอกภพ', titleEn: 'Nova Master', desc: 'ปลดปล่อยอัลติเมทสะสมครบ 3 ครั้ง', descEn: 'Cast Ultimate 3 times total' },
    { id: 'score_5k', icon: '👑', title: 'ตำนานแห่งกาแล็กซี', titleEn: 'Galaxy Legend', desc: 'ทำคะแนนเกิน 5,000 แต้มในรอบเดียว', descEn: 'Score 5,000+ in one run' },
    { id: 'bomb_blast', icon: '💣', title: 'มือระเบิดอวกาศ', titleEn: 'Demolitionist', desc: 'จุดระเบิดดาวโนวาเคลียร์สนามสำเร็จ', descEn: 'Clear orbs with a Nova Bomb' },
    { id: 'magnet_pull', icon: '🧲', title: 'พลังดึงดูดจักรวาล', titleEn: 'Gravity Pull', desc: 'ใช้ดาวแม่เหล็กดูดรวมดาวสำเร็จ', descEn: 'Merge using a Magnet orb' },
    { id: 'streak_3', icon: '🔥', title: 'วินัยจักรวาล', titleEn: '3-Day Streak', desc: 'เข้าเล่นเกมต่อเนื่องครบ 3 วัน', descEn: 'Play 3 consecutive days' },
    { id: 'challenge_win', icon: '⚔️', title: 'ผู้พิชิตคำท้าดวล', titleEn: 'Duel Champion', desc: 'ทำคะแนนแซงเป้าหมายในโหมดท้าดวลเพื่อน', descEn: 'Beat a friend challenge target' },
    { id: 'cosmetic_collector', icon: '🎨', title: 'นักสะสมจักรวาล', titleEn: 'Collector', desc: 'ปลดล็อกสกิน พื้นหลัง หรือเอฟเฟกต์ด้วยผงดาว', descEn: 'Unlock any cosmetic with Stardust' },
    { id: 'merge_500', icon: '🧮', title: 'นักรวมดาวมืออาชีพ', titleEn: 'Merge Machine', desc: 'รวมดาวสะสมครบ 500 ครั้ง', descEn: 'Merge 500 times in total' },
    { id: 'combo_8', icon: '⚡', title: 'พายุคอมโบ', titleEn: 'Combo Storm', desc: 'ทำคอมโบให้ถึง x8', descEn: 'Reach a x8 combo' },
    { id: 'streak_7', icon: '📆', title: 'ผู้พิทักษ์ทุกวัน', titleEn: '7-Day Streak', desc: 'เข้าเล่นเกมต่อเนื่องครบ 7 วัน', descEn: 'Play 7 consecutive days' },
    { id: 'quest_first', icon: '📋', title: 'ภารกิจแรก', titleEn: 'First Quest', desc: 'ทำภารกิจประจำวันสำเร็จครั้งแรก', descEn: 'Complete your first daily quest' },
    { id: 'quest_day', icon: '🎖️', title: 'ครบทั้งวัน', titleEn: 'Perfect Day', desc: 'ทำภารกิจประจำวันครบทั้ง 3 ข้อ', descEn: 'Complete all 3 daily quests in a day' },
    { id: 'quest_10', icon: '🏆', title: 'นักล่าภารกิจประจำวัน', titleEn: 'Quest Veteran', desc: 'ทำภารกิจประจำวันสะสมครบ 10 ข้อ', descEn: 'Complete 10 daily quests in total' },
    { id: 'zen_3k', icon: '🧘', title: 'จิตใจสงบ', titleEn: 'Inner Peace', desc: 'ทำคะแนนเกิน 3,000 ในโหมดเซน', descEn: 'Score 3,000+ in Zen mode' },
    { id: 'meteor_2k', icon: '☄️', title: 'รอดจากฝนดาวตก', titleEn: 'Storm Survivor', desc: 'ทำคะแนนเกิน 2,000 ในโหมดฝนดาวตก', descEn: 'Score 2,000+ in Meteor Storm' },
    { id: 'frost_boss', icon: '🧊', title: 'ละลายน้ำแข็ง', titleEn: 'Ice Breaker', desc: 'ปราบจอมราชันน้ำแข็ง', descEn: 'Defeat the Frost Warden' },
    { id: 'big_bang', icon: '💥', title: 'บิ๊กแบง!', titleEn: 'Big Bang!', desc: 'รวมซูเปอร์โนวาสองลูกให้เกิดบิ๊กแบง', descEn: 'Merge two Supernovas for a Big Bang' }
  ];

  const I18N = {
    th: {
      score: 'คะแนน',
      best: 'สูงสุด',
      next: 'ถัดไป',
      hold: 'เก็บ',
      energy: 'พลังงาน',
      skillSwap: 'สลับ',
      skillPulse: 'เขย่า',
      skillLaser: 'เลเซอร์',
      skillUlt: 'อัลติ',
      stardustUnit: 'ผงดาว',
      streakPrefix: 'ต่อเนื่อง',
      dayUnit: 'วัน',
      chooseMode: 'เลือกโหมดการเล่น',
      dailyBest: 'สถิติวันนี้',
      startPlay: 'เริ่มออกเดินทาง',
      skins: 'สกิน',
      shop: 'ร้านค้า',
      stats: 'สถิติ',
      codexTitle: 'คลังจักรวาล',
      tabSkins: 'สกิน',
      tabShop: 'ร้านค้า',
      tabCodex: 'ดาว',
      tabAch: 'เหรียญ',
      tabStats: 'สถิติ',
      challengeBtn: 'ท้าดวล',
      settingsBtn: 'ตั้งค่า',
      cancel: 'ยกเลิก',
      seedPlaceholder: 'ใส่รหัส เช่น CM-4829',
      playSeed: 'เล่น',
      createChallenge: 'สุ่มรหัส & คัดลอกลิงก์ท้าดวล',
      paused: 'หยุดชั่วคราว',
      resume: 'เล่นต่อ',
      restart: 'เริ่มเกมใหม่',
      changeMode: 'เปลี่ยนโหมดเกม',
      settingsAndReset: 'ตั้งค่า & รีเซ็ตข้อมูล',
      newBest: 'สถิติใหม่!',
      challengeWon: 'ชนะคำท้าดวล!',
      gameOver: 'จบเกม!',
      timeUp: 'หมดเวลา!',
      overflowSub: 'วงโคจรเต็มเกินขีดจำกัดแล้ว',
      timeUpSub: 'ครบ 3 นาทีแล้ว มาดูผลงานกันเลย!',
      finalScoreLabel: 'คะแนนรวม',
      finalModeLabel: 'โหมด / ระดับด่าน',
      finalTierLabel: 'ดาวระดับสูงสุด',
      finalMergeLabel: 'รวมดาว / คอมโบสูงสุด',
      finalStardustLabel: 'รางวัลผงดาวรอบนี้',
      finalBossRushLabel: 'บอสที่ปราบได้',
      playAgain: 'เล่นอีกครั้ง',
      shareCard: 'แชร์การ์ด',
      leaderboard: 'อันดับ',
      backMenu: 'กลับหน้าเลือกโหมด',
      shareTitle: 'การ์ดสรุปคะแนน',
      savePng: 'บันทึก PNG',
      copyScore: 'คัดลอกแต้ม',
      copyChallengeLink: 'คัดลอกลิงก์ท้าดวลเพื่อน',
      settingsTitle: 'ตั้งค่า & รีเซ็ต',
      langLabel: 'ภาษา / Language',
      sfxVol: 'เสียงเอฟเฟกต์ (SFX)',
      bgmVol: 'เพลงประกอบ (BGM)',
      themeLabel: 'ธีมหน้าจอ',
      ecoLabel: 'โหมดเย็น (ลด CPU/GPU)',
      tutorialOpen: 'ดูวิธีเล่น (3 ขั้นตอน)',
      resetSection: 'ระบบรีเซ็ตข้อมูล',
      resetSaveBtn: 'ล้างเซฟเกมค้างอยู่',
      resetRefundBtn: 'รีเซ็ตอัปเกรด & คืนผงดาว 100%',
      resetAllBtn: 'ล้างข้อมูลทั้งหมด (Factory Reset)',
      resetConfirm: 'แตะอีกครั้งเพื่อยืนยัน!',
      tutSkip: 'ข้าม',
      tutBack: 'ย้อนกลับ',
      tutNext: 'ถัดไป',
      tutDone: 'เริ่มเล่นเลย!',
      tagline: '🌈 สายรุ้ง • 💣 ระเบิด • 🧲 แม่เหล็ก • 10 สกิน',
      mergeHint: 'รวม!',
      tabQuests: 'ภารกิจ',
      questTitle: 'ภารกิจประจำวัน',
      questBonus: 'โบนัสทำครบทั้ง 3 ข้อ',
      questReset: 'รีเซ็ตทุกเที่ยงคืน',
      a11yTitle: 'การเข้าถึง',
      tierNumLabel: 'แสดงเลขระดับบนดาว (ช่วยคนตาบอดสี)',
      reduceMotionLabel: 'ลดแอนิเมชัน (ไม่สั่น/ไม่วูบแสง)',
      autoEcoLabel: 'สลับโหมดเย็นอัตโนมัติเมื่อเครื่องช้า',
      on: 'เปิด',
      off: 'ปิด',
      onlineNote: 'หมายเหตุ: อันดับปัจจุบันเก็บในเครื่อง (พร้อมเชื่อมต่อ Firebase/Supabase เมื่อต้องการอันดับออนไลน์)'
    },
    en: {
      score: 'SCORE',
      best: 'BEST',
      next: 'NEXT',
      hold: 'HOLD',
      energy: 'Energy',
      skillSwap: 'Swap',
      skillPulse: 'Pulse',
      skillLaser: 'Laser',
      skillUlt: 'Nova',
      stardustUnit: 'Dust',
      streakPrefix: 'Streak',
      dayUnit: 'd',
      chooseMode: 'Choose Mode',
      dailyBest: 'Daily Best',
      startPlay: 'Start Voyage',
      skins: 'Skins',
      shop: 'Shop',
      stats: 'Stats',
      codexTitle: 'Cosmic Vault',
      tabSkins: 'Skins',
      tabShop: 'Shop',
      tabCodex: 'Tiers',
      tabAch: 'Badges',
      tabStats: 'Stats',
      challengeBtn: 'Duel',
      settingsBtn: 'Settings',
      cancel: 'Cancel',
      seedPlaceholder: 'Code e.g. CM-4829',
      playSeed: 'Play',
      createChallenge: 'New Code & Copy Duel Link',
      paused: 'Paused',
      resume: 'Resume',
      restart: 'Restart',
      changeMode: 'Change Mode',
      settingsAndReset: 'Settings & Reset',
      newBest: 'New Best!',
      challengeWon: 'Duel Won!',
      gameOver: 'Game Over!',
      timeUp: "Time's Up!",
      overflowSub: 'Orbit exceeded the danger line',
      timeUpSub: '3 minutes complete! Check your score',
      finalScoreLabel: 'Total Score',
      finalModeLabel: 'Mode / Level',
      finalTierLabel: 'Highest Tier',
      finalMergeLabel: 'Merges / Max Combo',
      finalStardustLabel: 'Stardust Earned',
      finalBossRushLabel: 'Bosses Defeated',
      playAgain: 'Play Again',
      shareCard: 'Share Card',
      leaderboard: 'Ranks',
      backMenu: 'Back to Menu',
      shareTitle: 'Score Card',
      savePng: 'Save PNG',
      copyScore: 'Copy Score',
      copyChallengeLink: 'Copy Friend Duel Link',
      settingsTitle: 'Settings & Reset',
      langLabel: 'Language / ภาษา',
      sfxVol: 'SFX Volume',
      bgmVol: 'BGM Volume',
      themeLabel: 'Display Theme',
      ecoLabel: 'Eco Mode (Low CPU/GPU)',
      tutorialOpen: 'How to Play (3 Steps)',
      resetSection: 'Reset Data',
      resetSaveBtn: 'Clear Saved Run',
      resetRefundBtn: 'Refund All Upgrades (100% Dust)',
      resetAllBtn: 'Reset All Data (Factory Reset)',
      resetConfirm: 'Tap again to confirm!',
      tutSkip: 'Skip',
      tutBack: 'Back',
      tutNext: 'Next',
      tutDone: "Let's Play!",
      tagline: '🌈 Wildcard • 💣 Bomb • 🧲 Magnet • 10 Skins',
      mergeHint: 'MERGE!',
      tabQuests: 'Quests',
      questTitle: 'Daily Quests',
      questBonus: 'Bonus for clearing all 3',
      questReset: 'Resets at midnight',
      a11yTitle: 'Accessibility',
      tierNumLabel: 'Show tier numbers (colorblind aid)',
      reduceMotionLabel: 'Reduce motion (no shake / flashes)',
      autoEcoLabel: 'Auto Eco when device is slow',
      on: 'ON',
      off: 'OFF',
      onlineNote: 'Note: Leaderboard is stored locally on this device (ready for Firebase/Supabase online sync).'
    }
  };

  const TUTORIAL_STEPS = {
    th: [
      { icon: '🎯', title: 'เล็งจุดตกจริง & รวมดาว', body: 'ลากนิ้วหรือกด ←/→ เพื่อเล็ง — เส้นประจะแสดงจุดตกกระทบจริง พร้อมวงแสงสีทองเมื่อชนดาวระดับเดียวกัน! กดปุ่ม เก็บ (C) เพื่อฝากดาวไว้ใช้ทีหลังได้' },
      { icon: '🌈', title: 'ดาวพิเศษ 3 แบบ & 4 สกิล', body: 'ดาวสายรุ้งรวมได้ทุกลูก, ระเบิดโนวาเคลียร์หินล็อกรอบข้าง, แม่เหล็กดูดดาวเข้าหากัน — เก็บพลังงานได้สูงสุด 300% เพื่อใช้ สลับ, เขย่า, เลเซอร์ และอัลติ!' },
      { icon: '✨', title: 'ผงดาว, บอส 4 สาย & ท้าดวล', body: 'ปราบบอสอวกาศทั้ง 4 สายและเข้าเล่นต่อเนื่องเพื่อรับผงดาว ไปซื้ออัปเกรด สกินลับ ธีมสนาม และเอฟเฟกต์ในร้านค้า หรือแชร์ลิงก์ ?seed= ท้าดวลเพื่อน!' }
    ],
    en: [
      { icon: '🎯', title: 'Smart Aim & Hold Slot', body: 'Drag or press ←/→ to aim — the ghost preview shows the exact landing spot and glows gold when it will merge! Tap HOLD (C) to save an orb for later.' },
      { icon: '🌈', title: '3 Special Orbs & 4 Skills', body: 'Wildcard upgrades any orb, Nova Bomb blasts locked rocks, Magnet pulls nearby orbs together. Charge up to 300% energy for Swap, Pulse, Laser & Nova!' },
      { icon: '✨', title: 'Stardust, 4 Bosses & Duels', body: 'Defeat 4 boss types and keep your Daily Streak to earn Stardust for upgrades, secret skins, arena themes & FX. Share ?seed= links to duel friends!' }
    ]
  };

  return {
    TIERS, SKINS, SKIN_EXTRA, SKIN_SUBTITLES, ARENA_THEMES, MERGE_FX,
    GAME_MODES, BOSS_TYPES, UPGRADES, ACHIEVEMENTS, I18N, TUTORIAL_STEPS,
    LEVEL_THRESHOLDS: [0, 750, 1800, 3500, 6000, 9500, 14000, 20000, 28000],
    MAX_ENERGY: 300,
    COST_SWAP: 35,
    COST_PULSE: 50,
    COST_LASER: 75,
    COST_ULT_MIN: 100,
    TIME_ATTACK_SECONDS: 180,
    WORLD_W: 420,
    WORLD_H: 580,
    WALL_PAD: 12,
    FLOOR_Y: 566,
    SPAWN_Y: 64,
    DANGER_Y: 120,
    BASE_GRAVITY: 1080,
    MAX_VEL: 1100,
    MAX_VANGLE: 8.0,
    DROP_COOLDOWN: 0.4,
    KEYS: {
      BEST: 'cosmic_merge_best_v1',
      THEME: 'cosmic_merge_theme_v1',
      BGM: 'cosmic_merge_bgm_v1',
      SKIN: 'cosmic_merge_skin_v1',
      STATS: 'cosmic_merge_stats_v1',
      BOARD: 'cosmic_merge_board_v1',
      DAILY: 'cosmic_merge_daily_v1',
      ECO: 'cosmic_merge_eco_v1',
      SAVE: 'cosmic_merge_autosave_v1',
      LANG: 'cosmic_merge_lang_v1',
      AUDIO: 'cosmic_merge_audio_v1',
      TUTORIAL: 'cosmic_merge_tut_v1',
      A11Y: 'cosmic_merge_a11y_v1'
    }
  };
})();

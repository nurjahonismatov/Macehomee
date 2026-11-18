export type Shape = "box"|"table"|"bed"|"sofa"|"chair"|"cabinet"|"appliance"|"plant"|"lamp"|"rug"|"screen"|"bath"|"toilet"|"art"|"curtain"|"car_door";
export interface CatItem { kind: string; cat: string; name: { en: string; uz: string; ru: string }; w: number; d: number; h: number; color: string; shape: Shape; elev?: number; resizable?: boolean }
const I = (kind: string, cat: string, en: string, uz: string, ru: string, w: number, d: number, h: number, color: string, shape: Shape, elev = 0): CatItem => ({ kind, cat, name: { en, uz, ru }, w, d, h, color, shape, elev, resizable: true });

export const CATEGORIES = ["kitchen","living","bedroom","bathroom","office","garage","kids","dining"] as const;

export const CATALOG: CatItem[] = [
  I("k_cabinet","kitchen","Kitchen cabinet","Oshxona shkafi","Кухонный шкаф",600,600,900,"#e9e4dc","cabinet"),
  I("k_upper","kitchen","Upper cabinet","Yuqori shkaf","Верхний шкаф",800,350,700,"#e9e4dc","cabinet",1450),
  I("k_lower","kitchen","Lower cabinet","Pastki shkaf","Нижний шкаф",1200,600,900,"#d7cfc2","cabinet"),
  I("k_island","kitchen","Kitchen island","Oshxona oroli","Кухонный остров",2000,1000,920,"#f4f1ec","cabinet"),
  I("fridge","kitchen","Refrigerator","Muzlatgich","Холодильник",700,700,1900,"#d8dde2","appliance"),
  I("oven","kitchen","Oven","Duxovka","Духовка",600,600,900,"#2d2f33","appliance"),
  I("microwave","kitchen","Microwave","Mikroto'lqinli pech","Микроволновка",500,400,300,"#2d2f33","appliance",900),
  I("dishwasher","kitchen","Dishwasher","Idish yuvish mashinasi","Посудомойка",600,600,850,"#c9ced3","appliance"),
  I("k_sink","kitchen","Kitchen sink","Oshxona lavabosi","Кухонная мойка",800,600,900,"#b8c0c8","cabinet"),
  I("k_table","kitchen","Dining table","Ovqat stoli","Обеденный стол",1400,800,750,"#a67c52","table"),
  I("k_chair","kitchen","Chair","Stul","Стул",450,500,900,"#6d5a48","chair"),
  I("bar_stool","kitchen","Bar stool","Bar stuli","Барный стул",400,400,750,"#2f3336","chair"),
  I("k_shelf","kitchen","Shelf","Javon","Полка",1000,250,40,"#a67c52","box",1500),
  I("k_light","kitchen","Kitchen light","Oshxona chirog'i","Кухонный светильник",400,400,300,"#f2d58a","lamp",2300),
  I("hood","kitchen","Range hood","Havo so'rgich","Вытяжка",600,500,400,"#aab2ba","appliance",1700),
  I("sofa","living","Sofa","Divan","Диван",2200,900,850,"#5b6b7a","sofa"),
  I("armchair","living","Armchair","Kreslo","Кресло",850,850,850,"#8a6f5a","sofa"),
  I("coffee_table","living","Coffee table","Jurnal stoli","Журнальный столик",1100,600,420,"#8a6a4a","table"),
  I("tv_stand","living","TV stand","TV tumba","Тумба под ТВ",1800,450,500,"#3a3a3a","cabinet"),
  I("tv","living","Television","Televizor","Телевизор",1450,80,830,"#111111","screen",600),
  I("bookshelf","living","Bookshelf","Kitob javoni","Книжный шкаф",1000,350,2000,"#9b7653","cabinet"),
  I("floor_lamp","living","Floor lamp","Torsher","Торшер",400,400,1650,"#e8d9b0","lamp"),
  I("rug","living","Rug","Gilam","Ковёр",2400,1700,10,"#c9b89b","rug"),
  I("curtain","living","Curtains","Parda","Шторы",2000,100,2600,"#d8cdb8","curtain"),
  I("plant","living","Decorative plant","Manzarali o'simlik","Декоративное растение",500,500,1400,"#3f7a4a","plant"),
  I("wall_art","living","Wall art","Devoriy rasm","Картина",1000,40,700,"#c46a4a","art",1300),
  I("single_bed","bedroom","Single bed","Bir kishilik karavot","Односпальная кровать",900,2000,550,"#e6e1d8","bed"),
  I("double_bed","bedroom","Double bed","Ikki kishilik karavot","Двуспальная кровать",1600,2100,550,"#e6e1d8","bed"),
  I("wardrobe","bedroom","Wardrobe","Kiyim shkafi","Шкаф-купе",1800,600,2200,"#cdbfa8","cabinet"),
  I("nightstand","bedroom","Bedside table","Tumbochka","Прикроватная тумба",450,400,500,"#8a6a4a","cabinet"),
  I("dresser","bedroom","Dresser","Komod","Комод",1200,500,850,"#b49a7a","cabinet"),
  I("mirror","bedroom","Mirror","Oyna","Зеркало",600,30,1600,"#cfe3ee","art",300),
  I("b_desk","bedroom","Desk","Yozuv stoli","Письменный стол",1200,600,750,"#a67c52","table"),
  I("b_chair","bedroom","Chair","Stul","Стул",450,500,900,"#5b6b7a","chair"),
  I("b_rug","bedroom","Rug","Gilam","Ковёр",2000,1400,10,"#9aa6b2","rug"),
  I("b_lamp","bedroom","Lamp","Chiroq","Лампа",300,300,500,"#f2d58a","lamp",500),
  I("b_curtain","bedroom","Curtains","Parda","Шторы",1600,100,2600,"#b9c4cf","curtain"),
  I("bathtub","bathroom","Bathtub","Vanna","Ванна",1700,750,600,"#f7f7f7","bath"),
  I("shower","bathroom","Shower","Dush","Душ",900,900,2100,"#cfe3ee","box"),
  I("toilet","bathroom","Toilet","Unitaz","Унитаз",400,700,780,"#fafafa","toilet"),
  I("bath_sink","bathroom","Sink","Rakovina","Раковина",600,450,850,"#f2f2f2","cabinet"),
  I("bath_mirror","bathroom","Mirror","Oyna","Зеркало",600,30,800,"#cfe3ee","art",1100),
  I("bath_cab","bathroom","Cabinet","Shkafcha","Шкафчик",600,300,700,"#e9e4dc","cabinet",1200),
  I("washer","bathroom","Washing machine","Kir yuvish mashinasi","Стиральная машина",600,600,850,"#eeeeee","appliance"),
  I("bath_shelf","bathroom","Bathroom shelf","Hammom javoni","Полка для ванной",600,200,30,"#a0a8b0","box",1400),
  I("o_desk","office","Desk","Ish stoli","Рабочий стол",1600,800,750,"#7a5a3a","table"),
  I("o_chair","office","Office chair","Ofis kreslosi","Офисное кресло",600,600,1100,"#222222","chair"),
  I("o_shelf","office","Bookshelf","Kitob javoni","Книжный шкаф",900,350,2000,"#3a3a3a","cabinet"),
  I("computer","office","Computer","Kompyuter","Компьютер",200,450,450,"#222222","appliance",750),
  I("monitor","office","Monitor","Monitor","Монитор",600,60,380,"#111111","screen",900),
  I("desk_lamp","office","Desk lamp","Stol chirog'i","Настольная лампа",200,200,450,"#e8d9b0","lamp",750),
  I("filing","office","Filing cabinet","Hujjat shkafi","Картотечный шкаф",450,600,1300,"#8c949c","cabinet"),
  I("g_cab","garage","Storage cabinet","Saqlash shkafi","Шкаф для хранения",1000,500,1900,"#5c6670","cabinet"),
  I("tool_shelf","garage","Tool shelf","Asbob javoni","Стеллаж для инструментов",1200,400,1800,"#7a838c","cabinet"),
  I("workbench","garage","Workbench","Dastgoh","Верстак",1800,700,900,"#9b7653","table"),
  I("wall_rack","garage","Wall rack","Devor tokchasi","Настенная стойка",1500,200,800,"#6d757d","art",1000),
  I("garage_door","garage","Garage door","Garaj darvozasi","Гаражные ворота",2600,80,2200,"#c9ced3","car_door"),
  I("box","garage","Storage box","Saqlash qutisi","Ящик для хранения",600,400,400,"#b08a5a","box"),
  I("kid_bed","kids","Children's bed","Bolalar karavoti","Детская кровать",800,1600,450,"#a8d0e6","bed"),
  I("kid_desk","kids","Study desk","O'quv stoli","Учебный стол",1000,550,650,"#f2c86b","table"),
  I("kid_chair","kids","Chair","Stul","Стул",380,400,700,"#f28b6b","chair"),
  I("kid_shelf","kids","Bookshelf","Kitob javoni","Книжная полка",800,300,1200,"#7bbf8a","cabinet"),
  I("toy_box","kids","Toy storage","O'yinchoq qutisi","Ящик для игрушек",800,450,500,"#e6a8c8","box"),
  I("kid_decor","kids","Decoration","Bezak","Декор",700,40,500,"#7aa8f2","art",1200),
  I("d_table","dining","Dining table","Ovqat stoli","Обеденный стол",1800,900,750,"#7a5236","table"),
  I("d_chair","dining","Dining chair","Ovqat stuli","Обеденный стул",450,500,950,"#4a3a2e","chair"),
  I("d_cab","dining","Cabinet","Shkaf","Шкаф",1000,450,1900,"#8a6a4a","cabinet"),
  I("sideboard","dining","Sideboard","Bufet","Буфет",1600,450,850,"#6a4a32","cabinet"),
  I("chandelier","dining","Chandelier","Qandil","Люстра",800,800,500,"#e8c870","lamp",2200),
];
export const byKind = (k: string) => CATALOG.find((c) => c.kind === k) ?? CATALOG.find((c) => c.kind === k.replace(/^.*?_/, "")) ?? CATALOG[0]!;
export const itemName = (c: CatItem, lang: string) => (lang === "uz" || lang === "ru" ? c.name[lang] : c.name.en);

export const ROOM_TO_CAT: Record<string, string> = { living: "living", bedroom: "bedroom", kitchen: "kitchen", bathroom: "bathroom", dining: "dining", garage: "garage", office: "office", kids: "kids", laundry: "bathroom", storage: "garage", hall: "living", custom: "living" };

export const PAINTS = ["#ffffff","#f3ead8","#e3d3b8","#9a9da1","#222326","#5d7fa6","#6f8f6a","#7a5a43"];
export const WALLPAPERS = ["floral","geometric","minimal","brick","marble","wood","concrete","classic","abstract"];
export const FLOORS = ["wood","marble","tiles","concrete","carpet","laminate","stone"];
export const DOOR_STYLES = ["single","double","sliding","glass","wooden","modern","classic","interior","exterior"];
export const WINDOW_STYLES = ["single","double","sliding","panoramic","floor","arched","bay","minimal"];

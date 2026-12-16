import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { db } from "./firebase-client.js?v=zh-hant-1";
import { initReviews } from "./reviews.js?v=zh-hant-1";

const defaultTagline = "提供營業時間與菜單資訊，攜帶寵物前請先向店家確認。";
const randomTaglines = [
  "和毛孩一起，尋找美好的用餐時光。",
  "每一次相聚，都是值得珍藏的時光。",
  "探索城市裡的美味與溫暖。",
  "一起享受悠閒又美好的片刻。",
  "讓美食與陪伴點亮今天。",
];

const restaurants = {
  restaurant1: {
    name: "莫平方 m² café",
    tags: ["狗", "咖啡", "甜點"],
    logo: "img/店面(1)LOGO.jpg",
    tagline: "和毛孩一起享受舒適的咖啡時光。",
    reservation: "https://line.me/ti/p/4Zc_ZVruey",
    newsEyebrow: "莫平方最新消息",
    news: [
      { image: "img/n1.jpg", category: "公告", text: "菜單價格已調整，詳情請向店家確認。" },
      { image: "img/n2.jpg", category: "新菜單", text: "提供季節限定餐點。" },
    ],
    sideLabel: "MO² CAFÉ",
    sideCaption: "和毛孩一起\n放鬆片刻。",
    bannerAlt: "莫平方咖啡廳店內",
    eyebrow: "歡迎來到莫平方",
    heading: "與毛孩共度溫柔時光",
    description: "與毛孩一起享用咖啡與甜點的舒適咖啡廳。",
    galleryLabel: "莫平方的餐點與服務",
    gallery: [
      { image: "img/e1.png", alt: "使用當季水果的狗狗蛋糕", title: "特別日子的蛋糕", text: "提供適合毛孩生日或紀念日的蛋糕。" },
      { image: "img/e2.png", alt: "狗狗餐點", title: "與毛孩共享用餐時光", text: "和心愛的毛孩一起享受用餐時光。" },
      { image: "img/e3.png", alt: "店內寵物用品區", title: "寵物友善空間", text: "舒適的店內空間，適合與毛孩一起悠閒度過。" },
    ],
    visitEyebrow: "VISIT US",
    contacts: [
      { label: "地址", text: "台灣桃園市中壢區文昌路225巷32弄16號" },
      { label: "營業時間", text: "週一、二、四、五、日 11:00–15:00；週六 12:00–20:00；週三公休" },
      { label: "電話", text: "03-287-2487", href: "tel:+88632872487" },
      { label: "電子郵件", text: "inmuking1919@gmail.com", href: "mailto:inmuking1919@gmail.com" },
      { label: "菜單", text: "咖哩、丼飯、早午餐、甜點、寵物餐點（線上菜單）", href: "https://www.ubereats.com/tw/store/%E8%8E%AB%E5%B9%B3%E6%96%B9%E8%BC%95%E9%A3%9F%E5%92%96%E5%95%A1-mo2-cafe/dbtzqnYQXWqToPOcGJ9O1Q", external: true },
    ],
    mapQuery: "桃園市中壢區文昌路225巷32弄16號",
  },
  restaurant2: {
    name: "好運站",
    tags: ["狗", "寵物用品"],
    bodyClass: "restaurant-two",
    logo: "img/店面(2)LOGO.jpg",
    tagline: "和毛孩一起，在好運站享受舒適時光。",
    reservation: "https://line.me/R/ti/p/@186eqmil?oat_content=url",
    newsEyebrow: "好運站最新消息",
    news: [
      { image: "img/n(2)1.jpg", category: "新品", text: "提供可與毛孩一起享用的點心。" },
      { image: "img/n(2)2.jpg", category: "店內介紹", text: "歡迎在重新布置的店內放鬆休息。" },
    ],
    sideLabel: "好運站",
    sideCaption: "與毛孩一起\n享受新鮮時光。",
    bannerAlt: "好運站店內",
    eyebrow: "歡迎來到好運站",
    heading: "與毛孩同享好運站時光",
    description: "適合與毛孩一起用餐、享受咖啡時光的店家。",
    galleryLabel: "好運站的餐點與服務",
    gallery: [
      { image: "img/e(2)1.jpg", alt: "餐點前的狗狗", title: "毛孩用餐時間", text: "與毛孩一同享受美味餐點和歡樂時光。" },
      { image: "img/b(2)2.jpg", alt: "好運站店內與狗狗", title: "與毛孩放鬆的空間", text: "明亮舒適的空間，讓您與毛孩一起悠閒度過。" },
      { image: "img/e(2)3.jpg", alt: "手編寵物圍巾", title: "手編寵物圍巾", text: "一針一線手工編織，為毛孩帶來溫暖。" },
    ],
    visitEyebrow: "VISIT US",
    contacts: [
      { label: "地址", text: "台北市萬華區中華路二段416巷88號" },
      { label: "營業時間", text: "11:30–18:00（公休日請查看官方 Instagram）" },
      { label: "電話", text: "0981-345-930", href: "tel:+886981345930" },
      { label: "菜單", text: "早午餐、煎餃、咖哩、豬腳麵線、甜點、寵物餐點（官方 Instagram）", href: "https://www.instagram.com/haooyun/", external: true },
    ],
    mapQuery: "台北市萬華區中華路二段416巷88號",
  },
  restaurant3: {
    name: "MAO MAO LEE",
    tags: ["狗", "牛排", "義大利麵", "甜點"],
    bodyClass: "restaurant-three",
    logo: "img/店面(3)logo.jpg",
    tagline: "和毛孩一起享用牛排與義大利麵。",
    reservation: "https://line.me/R/ti/p/%40313kuyqb",
    newsEyebrow: "MAO MAO LEE 最新消息",
    news: [
      { image: "img/n(3)1.png", alt: "MAO MAO LEE 餐點", category: "新品", text: "推出新餐點，歡迎品嚐。" },
      { image: "img/n(3)2.png", alt: "MAO MAO LEE 寵物友善空間", category: "連假公告", text: "連假期間暫停營業，造訪前請確認營業日期。" },
    ],
    sideLabel: "MAO MAO LEE",
    sideCaption: "和毛孩一起\n享受愉快用餐時光。",
    bannerAlt: "MAO MAO LEE 店內",
    eyebrow: "歡迎來到 MAO MAO LEE",
    heading: "與毛孩共享放鬆時光",
    description: "可與毛孩一起品嚐牛排和義大利麵的餐廳。",
    galleryLabel: "MAO MAO LEE 餐點與店內",
    gallery: [
      { image: "img/e(3)1.png", alt: "與毛孩一同享用的餐點", title: "與毛孩一起用餐", text: "和毛孩一起度過愉快的用餐時光。" },
      { image: "img/e(3)2.png", alt: "MAO MAO LEE 餐點與甜點", title: "牛排與義大利麵", text: "從正餐到甜點都可以細細品嚐。" },
      { image: "img/e(3)3.png", alt: "MAO MAO LEE 舒適的店內", title: "舒適的店內", text: "和毛孩一起享受放鬆時光。" },
    ],
    visitEyebrow: "VISIT MAO MAO LEE",
    contacts: [
      { label: "地址", text: "台灣高雄市苓雅區意誠里新光路140巷25號" },
      { label: "營業時間", text: "週二至週日 11:00–14:00、17:00–21:30；週一公休" },
      { label: "電話", text: "07-269-3396", href: "tel:+88672693396" },
      { label: "菜單", text: "義式料理、燉飯、牛排、輕食、寵物餐點（菜單與預約）", href: "https://www.opentable.com.tw/restaurant/profile/208127", external: true },
      { label: "Facebook", text: "官方 Facebook 頁面", href: "https://www.facebook.com/maomaolee666/", external: true },
    ],
    mapQuery: "MAO MAO LEE 寵物餐廳, 802高雄市苓雅區意誠里新光路140巷25號",
    mapUrl: "https://www.google.com/maps/place/MAO+MAO+LEE+%E5%AF%B5%E7%89%A9%E9%A4%90%E5%BB%B3/@22.611338,120.29922,17z/data=!3m1!4b1!4m6!3m5!1s0x346e030766be7cf5:0x538d4dfa2afb8b78!8m2!3d22.611338!4d120.29922!16s%2Fg%2F11h41zbb5k?entry=ttu",
  },
  restaurant4: {
    name: "貳氖福商行",
    tags: ["狗", "早午餐", "輕食", "甜點", "咖啡"],
    logo: "img/店面(4)LOGO.jpg",
    reservation: "https://line.me/R/ti/p/@alivecafe",
    heroImage: "img/b(4)1.jpg",
    interiorImage: "img/b(4)2.jpg",
    sideImage: "img/b(4)2.jpg",
    heroPosition: "center 50%",
    heroPositionMobile: "center 50%",
    interiorPosition: "center 50%",
    sidePosition: "center 50%",
    newsImages: ["img/n(4)1.jpg", "img/n(4)2.jpg"],
    galleryImages: ["img/e(4)1.jpg", "img/e(4)2.jpg", "img/e(4)3.jpg"],
    tagline: defaultTagline,
    eyebrow: "ALIVE CAFE",
    heading: "手作甜點與咖啡廳餐點",
    description: "享用手作甜點與早午餐的咖啡廳。",
    newsEyebrow: "ALIVE CAFE",
    newsTitle: "推薦餐點",
    news: [
      { image: "img/n(4)1.jpg", category: "SWEETS", text: "以手作甜點享受甜蜜片刻。" },
      { image: "img/n(4)2.jpg", category: "BRUNCH", text: "也可享用早午餐與義大利麵。" },
    ],
    sideCaption: "用甜點與咖啡休息片刻。",
    galleryLabel: "ALIVE CAFE 推薦",
    gallery: [
      { image: "img/e(4)1.jpg", alt: "貳氖福商行咖啡時光", title: "甜蜜片刻", text: "歡迎享用手作甜點。" },
      { image: "img/e(4)2.jpg", alt: "貳氖福商行咖啡時光", title: "早午餐", text: "以輕食與早午餐悠閒度過。" },
      { image: "img/e(4)3.jpg", alt: "貳氖福商行咖啡時光", title: "咖啡時光", text: "享用咖啡或茶，休息片刻。" },
    ],
    contacts: [
      { label: "地址", text: "台北市中正區開封街一段73號2樓" },
      { label: "營業時間", text: "11:00–19:00（公休日請查看官方公告；公開資訊可能有差異）" },
      { label: "電話", text: "02-2361-6561", href: "tel:+886223616561" },
      { label: "菜單", text: "手作甜點、咖啡、茶、義大利麵、早午餐（菜單）", href: "https://www.openrice.com/zh-tw/taipei/r-%E8%B2%B3%E6%B0%96%E7%A6%8F%E5%95%86%E8%A1%8C-%E4%B8%AD%E6%AD%A3%E5%8D%80-%E8%8C%B6%E9%A1%9E%E9%A3%B2%E5%93%81-r612304/menus", external: true },
    ],
  },
  restaurant5: {
    name: "Takeout Burger&Cafe",
    tags: ["貓", "漢堡", "美式料理"],
    logo: "img/店面(5)LOGO.jpg",
    reservation: "https://www.instagram.com/takeoutburger5/",
    heroImage: "img/b(5)1.jpg",
    interiorImage: "img/b(5)2.jpg",
    sideImage: "img/b(5)2.jpg",
    heroPosition: "center 55%",
    heroPositionMobile: "center 52%",
    interiorPosition: "center 50%",
    sidePosition: "center 50%",
    newsImages: ["img/n(5)1.jpg", "img/n(5)2.jpg"],
    galleryImages: ["img/e(5)1.jpg", "img/e(5)2.jpg", "img/e(5)3.jpg"],
    tagline: defaultTagline,
    eyebrow: "TAKEOUT BURGER & CAFE",
    heading: "漢堡與美式餐點",
    description: "輕鬆享用漢堡的美式咖啡廳。",
    newsEyebrow: "TAKEOUT BURGER & CAFE",
    newsTitle: "推薦餐點",
    news: [
      { image: "img/n(5)1.jpg", category: "BURGER", text: "以漢堡享用滿足的午餐。" },
      { image: "img/n(5)2.jpg", category: "AMERICAN", text: "輕鬆享用美式餐點。" },
    ],
    sideCaption: "今天就來個漢堡吧。",
    galleryLabel: "TAKEOUT BURGER & CAFE 推薦",
    gallery: [
      { image: "img/e(5)1.jpg", alt: "Takeout Burger&Cafe 餐點", title: "漢堡午餐", text: "輕鬆享用漢堡。" },
      { image: "img/e(5)2.jpg", alt: "Takeout Burger&Cafe 餐點", title: "美式餐點", text: "適合想吃得飽足的日子。" },
      { image: "img/e(5)3.jpg", alt: "Takeout Burger&Cafe 餐點", title: "咖啡時光", text: "享受愉快的用餐時光。" },
    ],
    contacts: [
      { label: "地址", text: "台北市大安區延吉街160巷5-3號" },
      { label: "營業時間", text: "每天 11:00–22:30" },
      { label: "電話", text: "02-2775-4804", href: "tel:+886227754804" },
      { label: "菜單", text: "漢堡、配餐（2026 年菜單／官方 Instagram）", href: "https://www.instagram.com/takeoutburger5/", external: true },
    ],
  },
  restaurant6: {
    name: "貓嶼 Cat Island",
    tags: ["貓", "狗", "咖啡", "義大利麵", "甜點"],
    logo: "img/店面(6)LOGO.jpg",
    reservation: "https://inline.app/booking/-OkY1pX3G_0K5lhmZNBc:inline-live-4/-OkY1pcz3PpTlkLvYlKc?language=zh-hk",
    heroImage: "img/b(6)1.jpg",
    interiorImage: "img/b(6)2.jpg",
    sideImage: "img/b(6)2.jpg",
    heroPosition: "center 50%",
    heroPositionMobile: "center 50%",
    interiorPosition: "center 50%",
    sidePosition: "center 50%",
    newsImages: ["img/n(6)1.jpg", "img/n(6)2.jpg"],
    galleryImages: ["img/e(6)1.jpg", "img/e(6)2.jpg", "img/e(6)3.jpg"],
    tagline: defaultTagline,
    eyebrow: "CAT ISLAND CAFE",
    heading: "貓嶼的餐點與咖啡",
    description: "可享用義大利麵、鹹派與蛋糕的咖啡廳。",
    newsEyebrow: "CAT ISLAND CAFE",
    newsTitle: "推薦餐點",
    news: [
      { image: "img/n(6)1.jpg", category: "PASTA", text: "以義大利麵或千層麵享受悠閒午餐。" },
      { image: "img/n(6)2.jpg", category: "SWEETS", text: "以鹹派與蛋糕享受咖啡時光。" },
    ],
    sideCaption: "在貓嶼享受悠閒咖啡時光。",
    galleryLabel: "貓嶼推薦",
    gallery: [
      { image: "img/e(6)1.jpg", alt: "貓嶼 Cat Island 咖啡時光", title: "用餐時光", text: "享用義大利麵與千層麵。" },
      { image: "img/e(6)2.jpg", alt: "貓嶼 Cat Island 咖啡時光", title: "鹹派與甜點", text: "輕食之後來點甜點。" },
      { image: "img/e(6)3.jpg", alt: "貓嶼 Cat Island 咖啡時光", title: "咖啡時光", text: "喝杯咖啡，休息片刻。" },
    ],
    contacts: [
      { label: "地址", text: "台北市大安區復興南路二段180巷2號1樓" },
      { label: "營業時間", text: "每天 12:00–21:00（線上預約至 20:30）" },
      { label: "電話", text: "02-2703-7073", href: "tel:+886227037073" },
      { label: "菜單", text: "義大利麵、千層麵、鹹派、蛋糕、咖啡（線上預約與菜單）", href: "https://inline.app/booking/-OkY1pX3G_0K5lhmZNBc:inline-live-4/-OkY1pcz3PpTlkLvYlKc?language=zh-hk", external: true },
    ],
  },
  restaurant7: {
    name: "狗窩 GoWoof",
    tags: ["狗", "早午餐", "輕食", "咖啡", "寵物美容", "貓咪美容"],
    logo: "img/店面(7)LOGO.jpg",
    reservation: "https://line.me/ti/p/@gowoof",
    heroImage: "img/b(7)1.jpg",
    interiorImage: "img/b(7)2.jpg",
    sideImage: "img/b(7)2.jpg",
    heroPosition: "center 50%",
    heroPositionMobile: "center 50%",
    interiorPosition: "center 50%",
    sidePosition: "center 50%",
    newsImages: ["img/b(7)1.jpg", "img/n(7)2.jpg"],
    galleryImages: ["img/e(7)1.jpg", "img/e(7)2.jpg", "img/e(7)3.jpg"],
    tagline: defaultTagline,
    eyebrow: "GOWOOF CAFE",
    heading: "咖啡廳與寵物美容介紹",
    description: "可與毛孩一起享用早午餐與熱壓三明治的咖啡廳。",
    newsEyebrow: "GOWOOF CAFE",
    newsTitle: "推薦餐點",
    news: [
      { image: "img/b(7)1.jpg", category: "BRUNCH", text: "以熱壓三明治與咖啡享受早晨。" },
      { image: "img/n(7)2.jpg", category: "WITH YOUR DOG", text: "和毛孩一起享用早午餐。" },
    ],
    sideCaption: "早晨與毛孩一起放鬆。",
    galleryLabel: "GoWoof Cafe 推薦",
    gallery: [
      { image: "img/e(7)1.jpg", alt: "狗窩 GoWoof 咖啡時光", title: "早午餐", text: "悠閒享用早餐與輕食。" },
      { image: "img/e(7)2.jpg", alt: "狗窩 GoWoof 咖啡時光", title: "熱壓三明治", text: "搭配咖啡一起享用。" },
      { image: "img/e(7)3.jpg", alt: "狗窩 GoWoof 咖啡時光", title: "寵物美容", text: "美容服務位於附近的另一處設施。" },
    ],
    contacts: [
      { label: "地址", text: "台北市北投區吉利街149巷4號" },
      { label: "營業時間", text: "週二至週日 09:00–18:00；週一公休" },
      { label: "電話", text: "02-2823-6073", href: "tel:+886228236073" },
      { label: "菜單", text: "早午餐、熱壓三明治、輕食、咖啡、飲品（官方菜單）", href: "https://www.gowoof.com.tw/", external: true },
    ],
  },
  restaurant8: {
    name: "此木CIMU",
    tags: ["狗", "義式料理", "義大利麵", "燉飯", "甜點", "輕食"],
    logo: "img/店面(8)LOGO.jpg",
    reservation: "https://www.myfunnow.com/zh-tw/funbook/3385533424363/branch",
    heroImage: "img/b(8)1.jpg",
    interiorImage: "img/b(8)2.jpg",
    sideImage: "img/b(8)2.jpg",
    heroPosition: "center 50%",
    heroPositionMobile: "center 50%",
    interiorPosition: "center 50%",
    sidePosition: "center 50%",
    newsImages: ["img/n(8)1.jpg", "img/n(8)2.jpg"],
    galleryImages: ["img/e(8)1.jpg", "img/e(8)2.jpg", "img/e(8)3.jpg"],
    tagline: defaultTagline,
    eyebrow: "CIMU",
    heading: "此木的手作料理與甜點",
    description: "提供手作甜點與義大利麵的寵物友善餐廳。",
    newsEyebrow: "CIMU",
    newsTitle: "推薦餐點",
    news: [
      { image: "img/n(8)1.jpg", category: "PASTA", text: "享用現做義大利麵與燉飯。" },
      { image: "img/n(8)2.jpg", category: "DESSERT", text: "餐後歡迎品嚐手作甜點。" },
    ],
    sideCaption: "現做料理與甜點。",
    galleryLabel: "此木CIMU 推薦",
    gallery: [
      { image: "img/e(8)1.jpg", alt: "此木CIMU 餐點", title: "義大利麵", text: "細細品嚐現做餐點。" },
      { image: "img/e(8)2.jpg", alt: "此木CIMU 餐點", title: "燉飯", text: "悠閒享受用餐時光。" },
      { image: "img/e(8)3.jpg", alt: "此木CIMU 餐點", title: "手作甜點", text: "餐後享受甜蜜片刻。" },
    ],
    contacts: [
      { label: "地址", text: "桃園市中壢區興仁路二段67巷38號" },
      { label: "營業時間", text: "每天 10:00–18:00（依公開資訊，造訪前請確認）" },
      { label: "電話", text: "03-435-9598", href: "tel:+88634359598" },
      { label: "菜單", text: "義大利麵、燉飯、輕食、手作甜點（預約與菜單）", href: "https://www.myfunnow.com/zh-tw/funbook/3385533424363/branch", external: true },
    ],
  },
  restaurant9: {
    name: "Spaccie Coffee",
    tags: ["咖啡", "甜點", "輕食"],
    logo: "img/店面(9)LOGO.png",
    reservation: "https://www.instagram.com/spacciecoffee/",
    heroImage: "img/b(9)1.jpg",
    interiorImage: "img/b(9)2.jpeg",
    sideImage: "img/b(9)2.jpeg",
    heroPosition: "center 68%",
    heroPositionMobile: "center 62%",
    interiorPosition: "center 50%",
    sidePosition: "center 50%",
    newsImages: ["img/n(9)1.jpg", "img/n(9)2.jpg"],
    galleryImages: ["img/e(9)1.jpg", "img/e(9)2.jpg", "img/e(9)3.jpg"],
    tagline: defaultTagline,
    eyebrow: "SPACCIE COFFEE",
    heading: "咖啡與甜點",
    description: "可享用咖啡、抹茶與甜點的咖啡廳。",
    newsEyebrow: "SPACCIE COFFEE",
    newsTitle: "推薦餐點",
    news: [
      { image: "img/n(9)1.jpg", category: "COFFEE", text: "以咖啡或抹茶放鬆片刻。" },
      { image: "img/n(9)2.jpg", category: "SWEETS", text: "也可搭配戚風蛋糕或可麗露。" },
    ],
    sideCaption: "以咖啡與甜點休息片刻。",
    galleryLabel: "Spaccie Coffee 推薦",
    gallery: [
      { image: "img/e(9)1.jpg", alt: "Spaccie Coffee 咖啡時光", title: "咖啡休憩", text: "喝杯咖啡，休息片刻。" },
      { image: "img/e(9)2.jpg", alt: "貓、布丁與飲品", title: "咖啡廳時光", text: "以甜點放鬆片刻。" },
      { image: "img/e(9)3.jpg", alt: "杯中的抹茶拿鐵", title: "抹茶拿鐵", text: "享受抹茶咖啡時光。" },
    ],
    contacts: [
      { label: "地址", text: "台中市西區中美街113號" },
      { label: "營業時間", text: "平日 11:00–17:30；週末及公休日請查看官方 Instagram" },
      { label: "菜單", text: "咖啡、抹茶、戚風蛋糕、可麗露、輕食（官方 Instagram）", href: "https://www.instagram.com/spacciecoffee/", external: true },
    ],
  },
  restaurant10: {
    name: "御子柴｜Mikoshiba",
    tags: ["狗", "咖啡", "甜點"],
    logo: "img/店面(10)LOGO.png",
    reservation: "https://www.instagram.com/mikoshiba0405/",
    heroImage: "img/b(10)1.jpg",
    interiorImage: "img/b(10)2.jpg",
    sideImage: "img/b(10)2.jpg",
    heroPosition: "center 50%",
    heroPositionMobile: "center 50%",
    interiorPosition: "center 50%",
    sidePosition: "center 50%",
    newsImages: ["img/n(10)1.jpg", "img/n(10)2.jpg"],
    galleryImages: ["img/e(10)1.jpg", "img/e(10)2.jpg", "img/e(10)3.jpg"],
    tagline: defaultTagline,
    eyebrow: "MIKOSHIBA",
    heading: "咖啡與每日甜點",
    description: "可享用咖啡與每日甜點的咖啡廳。",
    newsEyebrow: "MIKOSHIBA",
    newsTitle: "推薦餐點",
    news: [
      { image: "img/n(10)1.jpg", category: "CAFE TIME", text: "咖啡與每日甜點。" },
      { image: "img/n(10)2.jpg", category: "TODAY'S SWEETS", text: "今日點心請查看官方 Instagram。" },
    ],
    sideCaption: "給自己午後的小獎勵。",
    galleryLabel: "御子柴推薦",
    gallery: [
      { image: "img/e(10)1.jpg", alt: "御子柴咖啡時光", title: "午後休憩", text: "悠閒享用咖啡。" },
      { image: "img/e(10)2.jpg", alt: "御子柴咖啡時光", title: "每日甜點", text: "享受當日限定的驚喜。" },
      { image: "img/e(10)3.jpg", alt: "御子柴咖啡時光", title: "咖啡時光", text: "享受甜點與放鬆時光。" },
    ],
    contacts: [
      { label: "地址", text: "台南市中西區海安路二段86巷15號" },
      { label: "營業時間", text: "14:00–19:00；每月公休日請查看官方 Instagram" },
      { label: "菜單", text: "咖啡、甜點（每日內容請查看官方 Instagram）", href: "https://www.instagram.com/mikoshiba0405/", external: true },
    ],
  },
};

function required(selector) {
  const element = document.querySelector(selector);
  if (!element) throw new Error(`缺少必要元件：${selector}`);
  return element;
}

function renderRestaurant(restaurant) {
  document.body.className = ["restaurant-site-page", restaurant.bodyClass].filter(Boolean).join(" ");
  document.title = `${restaurant.name}｜寵物友善餐廳`;
  document.querySelector('meta[name="description"]').content =
    restaurant.description || `${restaurant.name} 餐廳資訊。`;
  required("#hero-title").textContent = restaurant.name;
  required("#footer-name").textContent = restaurant.name;
  const logo = required("#restaurant-logo");
  if (restaurant.logo) {
    logo.src = restaurant.logo;
    logo.alt = `${restaurant.name} 標誌`;
    logo.hidden = false;
  } else {
    logo.hidden = true;
    logo.removeAttribute("src");
  }
  required("#restaurant-tagline").textContent = restaurant.tagline === defaultTagline
    ? randomTaglines[Math.floor(Math.random() * randomTaglines.length)]
    : restaurant.tagline || `${restaurant.name} 餐廳介紹`;
  const tagList = required("#restaurant-tags");
  tagList.replaceChildren(...(restaurant.tags || []).map((tag) => {
    const item = document.createElement("span");
    item.className = "theme-tag";
    item.textContent = tag;
    return item;
  }));
  const reservation = required("#restaurant-reservation");
  reservation.hidden = !restaurant.reservation;
  if (restaurant.reservation) {
    reservation.href = restaurant.reservation;
    reservation.textContent = "預約";
  }
  if (restaurant.heroImage) {
    required(".hero").style.backgroundImage = `url("${restaurant.heroImage}")`;
    const sideImage = restaurant.sideImage || restaurant.heroImage;
    required("#news-side-card").style.backgroundImage =
      `linear-gradient(180deg, rgba(35,29,20,.02) 25%, rgba(35,29,20,.72)), url("${sideImage}")`;
    required("#interior-banner").style.backgroundImage =
      `linear-gradient(rgba(247,239,223,.3), rgba(247,239,223,.3)), url("${restaurant.interiorImage || restaurant.heroImage}")`;
    document.body.style.setProperty("--hero-bg-position", restaurant.heroPosition || "center 48%");
    document.body.style.setProperty("--hero-bg-position-mobile", restaurant.heroPositionMobile || restaurant.heroPosition || "53% center");
    document.body.style.setProperty("--side-bg-position", `center, ${restaurant.sidePosition || "center"}`);
    document.body.style.setProperty("--interior-bg-position", `center, ${restaurant.interiorPosition || "center 48%"}`);
  }

  required("#news-eyebrow").textContent = restaurant.newsEyebrow || `${restaurant.name} 餐廳介紹`;
  required("#news-title").textContent = restaurant.newsTitle || "最新消息";
  const newsList = required("#news-list");
  const newsItems = restaurant.news || (restaurant.newsImages || []).map((image, index) => ({
    image,
    category: index === 0 ? "餐廳資訊" : "店內介紹",
    text: index === 0
      ? restaurant.description || `${restaurant.name} 的照片。營業日期與詳情請向店家或官方資訊確認。`
      : "營業時間與菜單請參考交通資訊。",
  }));
  newsItems.forEach((news) => {
    const article = document.createElement("article");
    article.className = "news-card";
    article.dataset.reveal = "";
    article.classList.add("is-visible");
    const image = document.createElement("img");
    image.src = news.image;
    image.alt = news.alt || "";
    image.loading = "lazy";
    const content = document.createElement("div");
    const category = document.createElement("span");
    category.className = "news-category";
    category.textContent = news.category || "餐廳資訊";
    const text = document.createElement("p");
    text.textContent = news.text || "";
    content.append(category, text);
    article.append(image, content);
    newsList.append(article);
  });
  const sideCard = required("#news-side-card");
  sideCard.setAttribute("aria-label", `${restaurant.name} 咖啡廳`);
  required("#side-label").textContent = restaurant.sideLabel || restaurant.name;
  const sideCaption = required("#side-caption");
  sideCaption.textContent = restaurant.sideCaption || "在咖啡廳休息片刻";
  sideCaption.style.whiteSpace = "pre-line";

  const banner = required("#interior-banner");
  banner.setAttribute("aria-label", restaurant.bannerAlt || `${restaurant.name} 店內示意圖`);
  required("#details-eyebrow").textContent = restaurant.eyebrow || "餐廳資訊";
  required("#services-title").textContent = restaurant.heading || `${restaurant.name} 餐廳介紹`;
  required("#details-copy").textContent = restaurant.description ||
    "營業時間及菜單詳情，請參考交通資訊。";
  const gallery = required("#service-gallery");
  gallery.setAttribute("aria-label", restaurant.galleryLabel || `${restaurant.name} 推薦`);
  const galleryItems = restaurant.gallery || (restaurant.galleryImages || []).map((image, index) => ({
    image,
    alt: `${restaurant.name} 示意圖 ${index + 1}`,
    title: index === 0 ? "推薦" : `推薦 ${index + 1}`,
    text: "介紹推薦餐點與服務。",
  }));
  galleryItems.forEach((item) => {
    const figure = document.createElement("figure");
    figure.dataset.reveal = "";
    figure.classList.add("is-visible");
    const image = document.createElement("img");
    image.src = item.image;
    image.alt = item.alt || "";
    image.loading = "lazy";
    const caption = document.createElement("figcaption");
    const heading = document.createElement("h3");
    heading.textContent = item.title || "推薦";
    const text = document.createElement("p");
    text.textContent = item.text || "";
    caption.append(heading, text);
    figure.append(image, caption);
    gallery.append(figure);
  });

  required("#visit-eyebrow").textContent = restaurant.visitEyebrow || "VISIT US";
  const contacts = required("#contact-details");
  const contactItems = restaurant.contacts || [{
    label: "餐廳資訊",
    text: "地址、電話與營業時間確認中。",
  }];
  contactItems.forEach((contact) => {
    const row = document.createElement("div");
    const label = document.createElement("dt");
    label.textContent = contact.label;
    const value = document.createElement("dd");
    if (contact.href) {
      const link = document.createElement("a");
      link.href = contact.href;
      link.textContent = contact.text;
      if (contact.external) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
      value.append(link);
    } else {
      value.textContent = contact.text;
    }
    row.append(label, value);
    contacts.append(row);
  });
  const mapLink = required("#map-link");
  const map = required("#access-map");
  if (restaurant.mapQuery) {
    const mapUrl = restaurant.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(restaurant.mapQuery)}`;
    mapLink.href = mapUrl;
    map.src = `https://maps.google.com/maps?q=${encodeURIComponent(restaurant.mapQuery)}&output=embed`;
    map.title = `${restaurant.name} 地圖`;
  } else {
    mapLink.hidden = true;
    map.hidden = true;
  }
  required("#restaurant-content").hidden = false;
}

const id = new URLSearchParams(location.search).get("id");
const status = required("#restaurant-status");
const fallbackRestaurant = restaurants[id];

async function loadRestaurant() {
  let restaurant = null;
  let statusMessage = "";
  let unpublished = false;

  if (db && id) {
    try {
      const snapshot = await getDoc(doc(db, "restaurantCatalog", id));
      if (snapshot.exists()) {
        const data = snapshot.data();
        unpublished = data.published === false;
        if (!unpublished) {
          restaurant = { ...fallbackRestaurant, ...data };
          if (typeof restaurant.name !== "string" || !restaurant.name.trim()) {
            throw new TypeError("Firestore 餐廳資料缺少 name。");
          }
        }
      } else if (fallbackRestaurant) {
        statusMessage = "雲端餐廳資料尚未建立，目前顯示既有資料。";
      }
    } catch (error) {
      console.error("Could not load restaurant catalog record:", error);
      statusMessage = "無法連接雲端餐廳資料，目前顯示既有資料。";
    }
  } else {
    statusMessage = "Firebase 設定不可用，目前顯示既有資料。";
  }

  if (unpublished) {
    status.textContent = "此餐廳目前未公開。";
    status.hidden = false;
    return;
  }

  if (!restaurant && fallbackRestaurant) restaurant = fallbackRestaurant;
  if (!restaurant) {
    status.textContent = "找不到這間餐廳的資料，請從首頁重新選擇。";
    status.hidden = false;
    return;
  }

  renderRestaurant(restaurant);
  initReviews("static", id);
  if (statusMessage) {
    status.textContent = statusMessage;
    status.hidden = false;
  }

  if (fallbackRestaurant) {
    import("./favorites.js?v=zh-hant-1")
      .then(({ initFavoriteButton }) => initFavoriteButton("static", id))
      .catch((error) => {
        console.error("Could not load favorite controls.", error);
        required("#favorite-button").hidden = true;
        required("#favorite-status").textContent =
          "無法載入收藏功能，您仍可瀏覽餐廳資訊。";
      });
  }
}

loadRestaurant().catch((error) => {
  console.error("Could not render restaurant.", error);
  status.textContent = "無法顯示餐廳資訊。";
  status.hidden = false;
});

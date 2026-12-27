// Shop ko sabai data yaha cha. Haat le edit garnu pardaina:
// admin.html > Publish bata naya file download garera yo file replace garnuhos.
window.STORE_DATA = {
  savedAt: 1,
  settings: {
    name: "Kasude", logo: "", tagline: "Kids, beauty and lifestyle", color: "#c3124a",
    announcement: "Free delivery on orders over Rs. 2,500",
    heroTitle: "A full face, in one box", heroText: "Lipstick, compact and mascara that go together, packed as one combo at one lower price.",
    heroCombo: "c1",
    phone: "", whatsapp: "", email: "", address: "", facebook: "", instagram: "", tiktok: "",
    deliveryFee: 120, freeOver: 2500, payQr: "",
    footerNote: "Sample products and prices are shown until the shop adds its own.",
    builderOn: true, tier1n: 3, tier1p: 10, tier2n: 5, tier2p: 15
  },
  // Site ka 3 bhaag. Name admin.html > Sections bata badalna milcha.
  sections: [
    { id: "kids", name: "Kasude Kids", text: "Clothes, toys and gentle care for little ones.", color: "#5cc1ea" },
    { id: "beauty", name: "Kasude Beauty", text: "Makeup, skin care, hair care and fragrance.", color: "#c3124a" },
    { id: "lifestyle", name: "Kasude Lifestyle", text: "Bags, home pieces and accessories.", color: "#1c6b58" }
  ],
  categories: [
    { id: "lips", name: "Lips", section: "beauty" }, { id: "face", name: "Face", section: "beauty" }, { id: "eyes", name: "Eyes", section: "beauty" },
    { id: "skin", name: "Skin care", section: "beauty" }, { id: "hair", name: "Hair care", section: "beauty" }, { id: "nails", name: "Nails", section: "beauty" }, { id: "scent", name: "Fragrance", section: "beauty" },
    { id: "kidswear", name: "Clothes", section: "kids" }, { id: "toys", name: "Toys", section: "kids" }, { id: "babycare", name: "Baby care", section: "kids" },
    { id: "bags", name: "Bags", section: "lifestyle" }, { id: "home", name: "Home", section: "lifestyle" }, { id: "wear", name: "Accessories", section: "lifestyle" }
  ],
  products: [
    { id: "p1", name: "Velvet matte lipstick", cat: "lips", kind: "lipstick", color: "#c4163f", price: 850, mrp: 990, stock: 40, size: "3.5 g", best: true, active: true, img: "",
      text: "A soft matte lipstick with full colour in one swipe.", use: "Start at the centre of the lips and work outwards. Blot, then add a second layer for stronger colour.", ingredients: "",
      shades: [{ name: "Cherry", hex: "#c4163f" }, { name: "Rosewood", hex: "#a8505a" }, { name: "Coral", hex: "#f0604d" }, { name: "Plum", hex: "#6d1f45" }] },
    { id: "p2", name: "Silk finish compact", cat: "face", kind: "compact", color: "#e0ab82", price: 1150, mrp: 0, stock: 25, size: "9 g", best: true, active: true, img: "",
      text: "A pressed powder that evens out skin tone and cuts shine.", use: "Press on with the puff, or sweep lightly with a brush over the T-zone.", ingredients: "",
      shades: [{ name: "Light", hex: "#f0c8a4" }, { name: "Medium", hex: "#e0ab82" }, { name: "Tan", hex: "#b97a50" }, { name: "Deep", hex: "#7d4a2d" }] },
    { id: "p3", name: "Lift and curl mascara", cat: "eyes", kind: "mascara", color: "#e8447a", price: 780, mrp: 900, stock: 32, size: "8 ml", best: true, active: true, img: "",
      text: "Black mascara with a slim brush that reaches the corner lashes.", use: "Wiggle the brush from root to tip. Let it dry before a second coat.", ingredients: "", shades: [] },
    { id: "p4", name: "Vitamin C face serum", cat: "skin", kind: "serum", color: "#ff9a1f", price: 1450, mrp: 1700, stock: 18, size: "30 ml", best: true, active: true, img: "",
      text: "A light morning serum for skin that looks dull.", use: "Use 3 to 4 drops on clean skin in the morning, then moisturiser and sunscreen.", ingredients: "", shades: [] },
    { id: "p5", name: "Everyday sunscreen", cat: "skin", kind: "tube", color: "#ffc83d", price: 990, mrp: 0, stock: 50, size: "50 ml", best: true, active: true, img: "",
      text: "A daily sunscreen that sits well under makeup.", use: "Apply generously 15 minutes before going out. Reapply every two hours in the sun.", ingredients: "", shades: [] },
    { id: "p6", name: "Aloe gel moisturiser", cat: "skin", kind: "jar", color: "#59b88a", price: 720, mrp: 0, stock: 30, size: "100 g", best: false, active: true, img: "",
      text: "A cooling gel cream for normal and oily skin.", use: "Smooth over clean face and neck, morning and night.", ingredients: "", shades: [] },
    { id: "p7", name: "Six shade eye palette", cat: "eyes", kind: "palette", color: "#b4553f", price: 1650, mrp: 1950, stock: 14, size: "12 g", best: true, active: true, img: "",
      text: "Three mattes and three shimmers for day and evening looks.", use: "Sweep the light shade over the lid, then build the deep shade in the crease.", ingredients: "", shades: [] },
    { id: "p8", name: "Gloss nail colour", cat: "nails", kind: "polish", color: "#e6265f", price: 320, mrp: 0, stock: 60, size: "10 ml", best: true, active: true, img: "",
      text: "A high shine nail colour with a wide brush.", use: "Two thin coats. Let each one dry for two minutes.", ingredients: "",
      shades: [{ name: "Raspberry", hex: "#e6265f" }, { name: "Marigold", hex: "#ffa51f" }, { name: "Teal", hex: "#168a8a" }, { name: "Blush", hex: "#f4a7b0" }] },
    { id: "p9", name: "Smooth care shampoo", cat: "hair", kind: "pump", color: "#2aa5a0", price: 680, mrp: 0, stock: 35, size: "250 ml", best: false, active: true, img: "",
      text: "A gentle shampoo for dry and frizzy hair.", use: "Massage into wet hair, rinse, and repeat if needed.", ingredients: "", shades: [] },
    { id: "p10", name: "Repair hair mask", cat: "hair", kind: "jar", color: "#f28a5b", price: 890, mrp: 0, stock: 22, size: "200 g", best: false, active: true, img: "",
      text: "A rich weekly mask for dry ends.", use: "Leave on damp hair for ten minutes, then rinse well.", ingredients: "", shades: [] },
    { id: "p11", name: "Rose eau de parfum", cat: "scent", kind: "perfume", color: "#f58fa6", price: 2400, mrp: 2800, stock: 9, size: "50 ml", best: true, active: true, img: "",
      text: "A rose fragrance for day and evening.", use: "Spray on the wrists and neck from a hand's distance.", ingredients: "", shades: [] },
    { id: "p12", name: "Tinted lip balm", cat: "lips", kind: "tube", color: "#ef6a7d", price: 380, mrp: 0, stock: 45, size: "10 g", best: false, active: true, img: "",
      text: "Soft colour with the feel of a balm.", use: "Apply any time lips feel dry.", ingredients: "",
      shades: [{ name: "Rose", hex: "#ef6a7d" }, { name: "Berry", hex: "#a62a5b" }] },
    { id: "k1", name: "Soft cotton tee", cat: "kidswear", kind: "tee", color: "#ffb526", price: 650, mrp: 0, stock: 30, size: "2 to 3 years", best: true, active: true, img: "",
      text: "A plain cotton tee for play and nap time.", use: "Machine wash cold with similar colours.", ingredients: "", shades: [{ name: "Marigold", hex: "#ffb526" }, { name: "Sky", hex: "#5cc1ea" }, { name: "Coral", hex: "#f0604d" }] },
    { id: "k2", name: "Cuddle teddy", cat: "toys", kind: "teddy", color: "#c98a55", price: 1250, mrp: 1450, stock: 16, size: "30 cm", best: true, active: true, img: "",
      text: "A soft bear to carry everywhere.", use: "Hand wash and dry in the shade.", ingredients: "", shades: [] },
    { id: "k3", name: "Building blocks", cat: "toys", kind: "blocks", color: "#e8447a", price: 980, mrp: 0, stock: 22, size: "24 pieces", best: true, active: true, img: "",
      text: "Chunky blocks that small hands can stack.", use: "Wipe clean with a damp cloth.", ingredients: "", shades: [] },
    { id: "k4", name: "Sipper bottle", cat: "babycare", kind: "sipper", color: "#46b6a4", price: 540, mrp: 0, stock: 40, size: "300 ml", best: false, active: true, img: "",
      text: "A bottle with two handles and a soft spout.", use: "Wash by hand before the first use.", ingredients: "", shades: [] },
    { id: "k5", name: "Gentle baby lotion", cat: "babycare", kind: "pump", color: "#8fb8f0", price: 620, mrp: 0, stock: 35, size: "200 ml", best: false, active: true, img: "",
      text: "A light lotion for after the bath.", use: "Smooth over dry skin after bathing.", ingredients: "", shades: [] },
    { id: "l1", name: "Canvas tote bag", cat: "bags", kind: "tote", color: "#d9b27c", price: 890, mrp: 1050, stock: 28, size: "38 x 40 cm", best: true, active: true, img: "",
      text: "A sturdy everyday bag for books, lunch or shopping.", use: "Spot clean with mild soap.", ingredients: "", shades: [{ name: "Sand", hex: "#d9b27c" }, { name: "Forest", hex: "#1f8a70" }, { name: "Ink", hex: "#34343f" }] },
    { id: "l2", name: "Scented jar candle", cat: "home", kind: "candle", color: "#e88f5a", price: 760, mrp: 0, stock: 24, size: "180 g", best: true, active: true, img: "",
      text: "A warm scent for the evening.", use: "Trim the wick before lighting. Never leave it burning alone.", ingredients: "", shades: [] },
    { id: "l3", name: "Stoneware mug", cat: "home", kind: "mug", color: "#3f7fb5", price: 480, mrp: 0, stock: 36, size: "350 ml", best: false, active: true, img: "",
      text: "A solid mug for tea or coffee.", use: "Wash by hand to keep the glaze bright.", ingredients: "", shades: [{ name: "Blue", hex: "#3f7fb5" }, { name: "Clay", hex: "#c5673f" }, { name: "Leaf", hex: "#6d9a4b" }] },
    { id: "l4", name: "Round sunglasses", cat: "wear", kind: "glasses", color: "#7a3f2a", price: 1350, mrp: 1600, stock: 12, size: "One size", best: true, active: true, img: "",
      text: "Round frames with dark lenses.", use: "Keep in a case when not in use.", ingredients: "", shades: [{ name: "Brown", hex: "#7a3f2a" }, { name: "Black", hex: "#26222b" }, { name: "Rose", hex: "#d9778c" }] }
  ],
  combos: [
    { id: "c1", name: "Everyday glam combo", text: "Lips, face and eyes for a quick daily look.", items: ["p1", "p2", "p3"], price: 2290, img: "", active: true },
    { id: "c2", name: "Morning skin combo", text: "Serum, moisturiser and sunscreen, in the order you use them.", items: ["p4", "p6", "p5"], price: 2590, img: "", active: true },
    { id: "c3", name: "Festival gift box", text: "Perfume, lipstick, nail colour and an eye palette, ready to gift.", items: ["p11", "p1", "p8", "p7"], price: 4390, img: "", active: true },
    { id: "c4", name: "Hair repair duo", text: "Shampoo and mask for dry, frizzy hair.", items: ["p9", "p10"], price: 1290, img: "", active: true },
    { id: "c5", name: "Play time pack", text: "A teddy, a set of blocks and a soft tee.", items: ["k2", "k3", "k1"], price: 2490, img: "", active: true },
    { id: "c6", name: "Slow evening pack", text: "A candle and a mug for a quiet hour.", items: ["l2", "l3"], price: 1090, img: "", active: true }
  ],
  offers: [
    { id: "o1", kind: "sale", title: "Eye makeup sale", text: "Price drops on the product by itself. No code needed.", scope: "eyes", type: "percent", value: 15, code: "", min: 0, start: "", end: "2027-01-31", active: true },
    { id: "o2", kind: "coupon", title: "First order", text: "Use this code in the cart.", scope: "all", type: "percent", value: 10, code: "WELCOME10", min: 1000, start: "", end: "", active: true },
    { id: "o3", kind: "coupon", title: "Big basket saving", text: "For orders of Rs. 4,000 or more.", scope: "all", type: "flat", value: 500, code: "SAVE500", min: 4000, start: "", end: "", active: true }
  ]
};

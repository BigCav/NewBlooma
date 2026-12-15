// Private preview pages made for Hamilton salons that have not signed up to Blooma (December 2026).
// Built only from each salon's own public menu (Fresha or its website). Served at /demo/<key>, never indexed, nothing bookable.
// To remove them all: delete this file and src/app/demo.

export type DemoService = { cat: string; name: string; desc: string; dur: number; cents: number; from: boolean };
export type DemoSalon = { key: string; name: string; address: string; type: string; hours: ({ from: string; to: string } | null)[] | null; team: { name: string; role: string }[]; cats: string[]; services: DemoService[] };

export const DEMO_SALONS: DemoSalon[] = [
 {
  "key": "dlux-hair-beauty-2161be384a",
  "name": "D'LUX Hair & Beauty",
  "address": "Unit F, 313 Barton Street, Hamilton Central",
  "type": "Hair and beauty salon",
  "hours": [
   null,
   {
    "from": "10:00",
    "to": "18:00"
   },
   {
    "from": "10:00",
    "to": "18:00"
   },
   {
    "from": "10:00",
    "to": "15:00"
   },
   {
    "from": "10:00",
    "to": "19:00"
   },
   {
    "from": "10:00",
    "to": "19:00"
   },
   null
  ],
  "team": [
   {
    "name": "Maline",
    "role": "Senior Hairstylist"
   },
   {
    "name": "Rani",
    "role": "Senior Hairstylist"
   }
  ],
  "cats": [
   "Women's Hair Cuts",
   "Hair Styles, Straightening & Curls",
   "Hair Wash & Cut Packages",
   "Men's Hair",
   "Kids' Hair",
   "Men's Colour & Cut Packages",
   "Women's Hair Colour",
   "Highlights, Foils, Balayage & Bleach",
   "Toner Only",
   "Keratin, Smoothing, Nanoplasty & Chemical Straightening",
   "Mini Basin Hair Spa Treatments",
   "Face Threading & Waxing",
   "Body Waxing",
   "Tinting & Henna",
   "Facials",
   "Brow & Lash Combos",
   "Body Massage",
   "Eyelash Extensions",
   "Permanent Makeup"
  ],
  "services": [
   {
    "cat": "Women's Hair Cuts",
    "name": "Hair Trim (One Length)",
    "desc": "",
    "dur": 30,
    "cents": 3000,
    "from": false
   },
   {
    "cat": "Women's Hair Cuts",
    "name": "Style Hair Cut",
    "desc": "",
    "dur": 45,
    "cents": 4500,
    "from": false
   },
   {
    "cat": "Women's Hair Cuts",
    "name": "Under Cut",
    "desc": "",
    "dur": 10,
    "cents": 1500,
    "from": false
   },
   {
    "cat": "Hair Styles, Straightening & Curls",
    "name": "Hair Straightening (dry hair)",
    "desc": "",
    "dur": 0,
    "cents": 4000,
    "from": true
   },
   {
    "cat": "Hair Styles, Straightening & Curls",
    "name": "Hair Curls (dry hair)",
    "desc": "",
    "dur": 0,
    "cents": 4000,
    "from": true
   },
   {
    "cat": "Hair Wash & Cut Packages",
    "name": "Hair Wash + Scalp Massage & Blow-Wave Finish",
    "desc": "",
    "dur": 0,
    "cents": 5900,
    "from": false
   },
   {
    "cat": "Hair Wash & Cut Packages",
    "name": "Hair Cut + Wash + Scalp Massage & Blow-Wave or Straightening",
    "desc": "",
    "dur": 0,
    "cents": 7000,
    "from": true
   },
   {
    "cat": "Hair Wash & Cut Packages",
    "name": "Hair Cut + Wash + Olaplex/Protein Treatment + Scalp Massage & Blow-Wave or Straightening",
    "desc": "",
    "dur": 80,
    "cents": 7900,
    "from": true
   },
   {
    "cat": "Men's Hair",
    "name": "Men's Style Hair Cut",
    "desc": "",
    "dur": 30,
    "cents": 3000,
    "from": false
   },
   {
    "cat": "Men's Hair",
    "name": "Men's Wash + Cut + Scalp Massage & Styling",
    "desc": "",
    "dur": 0,
    "cents": 5000,
    "from": false
   },
   {
    "cat": "Kids' Hair",
    "name": "Boy's Hair Cut",
    "desc": "",
    "dur": 0,
    "cents": 2500,
    "from": false
   },
   {
    "cat": "Kids' Hair",
    "name": "Girl's Hair Cut",
    "desc": "",
    "dur": 0,
    "cents": 2500,
    "from": false
   },
   {
    "cat": "Men's Colour & Cut Packages",
    "name": "Hair Cut + Global Colour & Styling",
    "desc": "",
    "dur": 0,
    "cents": 7900,
    "from": false
   },
   {
    "cat": "Women's Hair Colour",
    "name": "Root Touch-Up (regrowth, styled)",
    "desc": "",
    "dur": 90,
    "cents": 9000,
    "from": true
   },
   {
    "cat": "Women's Hair Colour",
    "name": "Global Colour – Short Hair",
    "desc": "",
    "dur": 0,
    "cents": 12000,
    "from": true
   },
   {
    "cat": "Highlights, Foils, Balayage & Bleach",
    "name": "Half Head Foils + Toner & Finish – Short Hair",
    "desc": "Finished with blow-wave, straightening or curls",
    "dur": 0,
    "cents": 17900,
    "from": true
   },
   {
    "cat": "Highlights, Foils, Balayage & Bleach",
    "name": "Full Head Foils + Toner & Finish – Short Hair",
    "desc": "Finished with blow-wave, straightening or curls",
    "dur": 0,
    "cents": 24900,
    "from": false
   },
   {
    "cat": "Highlights, Foils, Balayage & Bleach",
    "name": "Balayage + Toner & Finish – Short Hair",
    "desc": "Finished with blow-wave, straightening or curls",
    "dur": 0,
    "cents": 29900,
    "from": false
   },
   {
    "cat": "Toner Only",
    "name": "Toner Application – Short Hair",
    "desc": "",
    "dur": 0,
    "cents": 5000,
    "from": true
   },
   {
    "cat": "Keratin, Smoothing, Nanoplasty & Chemical Straightening",
    "name": "Brazilian Keratin – Short Hair",
    "desc": "",
    "dur": 0,
    "cents": 9900,
    "from": true
   },
   {
    "cat": "Keratin, Smoothing, Nanoplasty & Chemical Straightening",
    "name": "Nanoplasty Straightening – Short Hair",
    "desc": "",
    "dur": 0,
    "cents": 29900,
    "from": true
   },
   {
    "cat": "Mini Basin Hair Spa Treatments",
    "name": "Olaplex Hair Treatment",
    "desc": "Repairs dry, brittle or damaged hair; adds moisture and shine",
    "dur": 0,
    "cents": 5900,
    "from": true
   },
   {
    "cat": "Mini Basin Hair Spa Treatments",
    "name": "Protein Treatment",
    "desc": "Strengthens damaged hair and reduces breakage and split ends",
    "dur": 0,
    "cents": 4900,
    "from": true
   },
   {
    "cat": "Face Threading & Waxing",
    "name": "Eyebrows",
    "desc": "",
    "dur": 0,
    "cents": 1000,
    "from": false
   },
   {
    "cat": "Face Threading & Waxing",
    "name": "Full Face",
    "desc": "",
    "dur": 0,
    "cents": 4500,
    "from": false
   },
   {
    "cat": "Body Waxing",
    "name": "Underarms",
    "desc": "",
    "dur": 0,
    "cents": 2000,
    "from": false
   },
   {
    "cat": "Body Waxing",
    "name": "Full Legs",
    "desc": "",
    "dur": 0,
    "cents": 5000,
    "from": false
   },
   {
    "cat": "Body Waxing",
    "name": "First-Time Brazilian",
    "desc": "",
    "dur": 0,
    "cents": 5900,
    "from": false
   },
   {
    "cat": "Tinting & Henna",
    "name": "Eyebrow Tint",
    "desc": "",
    "dur": 0,
    "cents": 1500,
    "from": false
   },
   {
    "cat": "Facials",
    "name": "Exfoliating Clean Up",
    "desc": "Soft, in-depth nourishing skin care",
    "dur": 45,
    "cents": 6500,
    "from": false
   },
   {
    "cat": "Facials",
    "name": "Hydra Facial",
    "desc": "",
    "dur": 60,
    "cents": 9000,
    "from": false
   },
   {
    "cat": "Facials",
    "name": "Deluxe Signature Facial",
    "desc": "Exfoliation, hydration, brightening and glow, with upper-body massage",
    "dur": 90,
    "cents": 14900,
    "from": false
   },
   {
    "cat": "Brow & Lash Combos",
    "name": "Eyebrow Shape & Tint",
    "desc": "",
    "dur": 0,
    "cents": 2500,
    "from": false
   },
   {
    "cat": "Brow & Lash Combos",
    "name": "Eyelash Lift & Tint",
    "desc": "",
    "dur": 0,
    "cents": 6000,
    "from": false
   },
   {
    "cat": "Brow & Lash Combos",
    "name": "Eyebrow Lamination",
    "desc": "",
    "dur": 0,
    "cents": 8500,
    "from": false
   },
   {
    "cat": "Body Massage",
    "name": "Relaxing Body Massage",
    "desc": "",
    "dur": 60,
    "cents": 8000,
    "from": false
   },
   {
    "cat": "Eyelash Extensions",
    "name": "Natural Set",
    "desc": "",
    "dur": 0,
    "cents": 7500,
    "from": false
   },
   {
    "cat": "Eyelash Extensions",
    "name": "Volume Set",
    "desc": "",
    "dur": 0,
    "cents": 9900,
    "from": false
   },
   {
    "cat": "Permanent Makeup",
    "name": "Microblading Eyebrows",
    "desc": "",
    "dur": 0,
    "cents": 35000,
    "from": false
   }
  ]
 },
 {
  "key": "stone-hair-beauty-4520b2e0b3",
  "name": "Stone Hair and Beauty Salon",
  "address": "641 Victoria Street, Hamilton Central",
  "type": "Hair and beauty salon",
  "hours": [
   {
    "from": "09:00",
    "to": "18:00"
   },
   {
    "from": "09:00",
    "to": "18:00"
   },
   {
    "from": "09:00",
    "to": "18:00"
   },
   {
    "from": "09:00",
    "to": "18:00"
   },
   {
    "from": "09:00",
    "to": "18:00"
   },
   {
    "from": "09:00",
    "to": "17:30"
   },
   {
    "from": "09:00",
    "to": "17:30"
   }
  ],
  "team": [
   {
    "name": "Sukhjit",
    "role": "Beautician"
   },
   {
    "name": "Simranjit",
    "role": "Hair dresser"
   },
   {
    "name": "Ramandeep",
    "role": "Beauty therapist"
   },
   {
    "name": "Pawandeep",
    "role": "Hair dresser"
   },
   {
    "name": "Money",
    "role": "Beauty and hair dresser"
   },
   {
    "name": "Sandeep",
    "role": "Hair dresser"
   },
   {
    "name": "Veerpal",
    "role": "Team member"
   }
  ],
  "cats": [
   "Full arms",
   "Hair",
   "Face",
   "Body"
  ],
  "services": [
   {
    "cat": "Full arms",
    "name": "Full arms wax",
    "desc": "",
    "dur": 20,
    "cents": 3900,
    "from": false
   },
   {
    "cat": "Hair",
    "name": "Haircut",
    "desc": "",
    "dur": 40,
    "cents": 4500,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Wash only",
    "desc": "",
    "dur": 20,
    "cents": 2500,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Deluxe hair package",
    "desc": "",
    "dur": 45,
    "cents": 8500,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Roots colour",
    "desc": "",
    "dur": 45,
    "cents": 2000,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Global colour",
    "desc": "",
    "dur": 60,
    "cents": 14900,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Full head foils",
    "desc": "",
    "dur": 60,
    "cents": 19900,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Balayage",
    "desc": "",
    "dur": 60,
    "cents": 19900,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Full head bleach",
    "desc": "",
    "dur": 60,
    "cents": 15000,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Keratin treatment",
    "desc": "",
    "dur": 60,
    "cents": 16000,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Keratin smoothing",
    "desc": "",
    "dur": 110,
    "cents": 19900,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Permanent hair straightening",
    "desc": "",
    "dur": 150,
    "cents": 28000,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Nanoplasty",
    "desc": "",
    "dur": 60,
    "cents": 19900,
    "from": true
   },
   {
    "cat": "Face",
    "name": "Eyebrows",
    "desc": "",
    "dur": 5,
    "cents": 800,
    "from": true
   },
   {
    "cat": "Face",
    "name": "Eyebrow tint",
    "desc": "",
    "dur": 15,
    "cents": 2000,
    "from": false
   },
   {
    "cat": "Face",
    "name": "Face wax",
    "desc": "",
    "dur": 15,
    "cents": 3900,
    "from": true
   },
   {
    "cat": "Face",
    "name": "Full face wax",
    "desc": "",
    "dur": 10,
    "cents": 4500,
    "from": true
   },
   {
    "cat": "Face",
    "name": "Eyelash lift",
    "desc": "",
    "dur": 50,
    "cents": 8000,
    "from": true
   },
   {
    "cat": "Face",
    "name": "Natural eyelash extensions",
    "desc": "",
    "dur": 45,
    "cents": 7500,
    "from": true
   },
   {
    "cat": "Face",
    "name": "Volume set eyelashes",
    "desc": "",
    "dur": 60,
    "cents": 9900,
    "from": true
   },
   {
    "cat": "Face",
    "name": "Mega volume set eyelashes",
    "desc": "",
    "dur": 70,
    "cents": 11000,
    "from": true
   },
   {
    "cat": "Face",
    "name": "Hydra facial",
    "desc": "",
    "dur": 45,
    "cents": 9000,
    "from": true
   },
   {
    "cat": "Face",
    "name": "BB glow facial",
    "desc": "",
    "dur": 45,
    "cents": 18000,
    "from": false
   },
   {
    "cat": "Body",
    "name": "Underarms",
    "desc": "",
    "dur": 20,
    "cents": 1500,
    "from": false
   },
   {
    "cat": "Body",
    "name": "Half legs",
    "desc": "",
    "dur": 15,
    "cents": 2500,
    "from": true
   },
   {
    "cat": "Body",
    "name": "Full legs",
    "desc": "",
    "dur": 20,
    "cents": 5000,
    "from": true
   },
   {
    "cat": "Body",
    "name": "Full Brazilian waxing",
    "desc": "",
    "dur": 20,
    "cents": 6000,
    "from": true
   },
   {
    "cat": "Body",
    "name": "Follow-up Brazilian waxing",
    "desc": "",
    "dur": 20,
    "cents": 5000,
    "from": true
   }
  ]
 },
 {
  "key": "glam-hair-beauty-1a59c8f298",
  "name": "Glam Hair and Beauty",
  "address": "314 Grey Street, Hamilton East",
  "type": "Hair and beauty salon",
  "hours": [
   {
    "from": "09:00",
    "to": "17:00"
   },
   {
    "from": "09:00",
    "to": "18:00"
   },
   {
    "from": "09:00",
    "to": "18:00"
   },
   {
    "from": "09:00",
    "to": "18:00"
   },
   {
    "from": "09:00",
    "to": "18:00"
   },
   {
    "from": "09:00",
    "to": "18:00"
   },
   {
    "from": "10:00",
    "to": "17:00"
   }
  ],
  "team": [
   {
    "name": "Chami",
    "role": "Senior Hairdresser"
   },
   {
    "name": "Rachana",
    "role": "Senior Beautician & Stylist"
   },
   {
    "name": "Aman",
    "role": "Senior Hairstylist/Beautician"
   }
  ],
  "cats": [
   "Hair Colour",
   "Keratin Treatment",
   "Female Haircut and Style",
   "Kids Cut",
   "Men's Haircut and Colour Services",
   "Make Up and Hair Styling",
   "Threading / Waxing",
   "Manicure and Pedicure",
   "Hair Extensions",
   "Facials",
   "Lash Extensions",
   "Waxing Services",
   "Highlights and Colour Services",
   "Eyebrows & Eyelashes"
  ],
  "services": [
   {
    "cat": "Hair Colour",
    "name": "Global Colour with Treatment and style finish",
    "desc": "",
    "dur": 100,
    "cents": 12000,
    "from": true
   },
   {
    "cat": "Hair Colour",
    "name": "Regrowth touch up",
    "desc": "",
    "dur": 80,
    "cents": 6500,
    "from": true
   },
   {
    "cat": "Hair Colour",
    "name": "Regrowth with Blow Wave or Iron Straightening",
    "desc": "",
    "dur": 120,
    "cents": 9000,
    "from": false
   },
   {
    "cat": "Keratin Treatment",
    "name": "Keratin Treatment (Any Length)",
    "desc": "",
    "dur": 120,
    "cents": 9900,
    "from": false
   },
   {
    "cat": "Keratin Treatment",
    "name": "Hair Spa",
    "desc": "",
    "dur": 30,
    "cents": 6500,
    "from": false
   },
   {
    "cat": "Female Haircut and Style",
    "name": "Wash and Blow Wave",
    "desc": "",
    "dur": 45,
    "cents": 5500,
    "from": false
   },
   {
    "cat": "Female Haircut and Style",
    "name": "Hair Wash with Blow Dry and Iron Straightening",
    "desc": "",
    "dur": 60,
    "cents": 6000,
    "from": true
   },
   {
    "cat": "Female Haircut and Style",
    "name": "Iron Straightening on Dry Hair",
    "desc": "",
    "dur": 60,
    "cents": 4500,
    "from": true
   },
   {
    "cat": "Kids Cut",
    "name": "Kids Hair Cut (Boy) 10 years and under",
    "desc": "",
    "dur": 20,
    "cents": 2500,
    "from": false
   },
   {
    "cat": "Kids Cut",
    "name": "Kids Hair Cut (Girl) 10 years and under",
    "desc": "",
    "dur": 30,
    "cents": 2800,
    "from": false
   },
   {
    "cat": "Men's Haircut and Colour Services",
    "name": "Men's Hair Cut with Shampoo and Conditioner",
    "desc": "",
    "dur": 30,
    "cents": 4500,
    "from": false
   },
   {
    "cat": "Men's Haircut and Colour Services",
    "name": "Men's Highlights with Toner",
    "desc": "",
    "dur": 60,
    "cents": 9900,
    "from": true
   },
   {
    "cat": "Make Up and Hair Styling",
    "name": "Hair Up",
    "desc": "",
    "dur": 60,
    "cents": 6500,
    "from": true
   },
   {
    "cat": "Make Up and Hair Styling",
    "name": "Event Make Up",
    "desc": "",
    "dur": 60,
    "cents": 8500,
    "from": false
   },
   {
    "cat": "Make Up and Hair Styling",
    "name": "Event Make Up and Hair Style",
    "desc": "",
    "dur": 90,
    "cents": 16900,
    "from": true
   },
   {
    "cat": "Threading / Waxing",
    "name": "Eyebrows Threading / Waxing",
    "desc": "",
    "dur": 10,
    "cents": 1000,
    "from": false
   },
   {
    "cat": "Threading / Waxing",
    "name": "Eyebrows + Upper Lip + Chin Combo",
    "desc": "",
    "dur": 10,
    "cents": 2500,
    "from": false
   },
   {
    "cat": "Manicure and Pedicure",
    "name": "Buff, Shape & Gel Polish - Hands",
    "desc": "",
    "dur": 25,
    "cents": 4000,
    "from": false
   },
   {
    "cat": "Manicure and Pedicure",
    "name": "Buff, Shape & Shellac - Toes",
    "desc": "",
    "dur": 30,
    "cents": 4000,
    "from": false
   },
   {
    "cat": "Manicure and Pedicure",
    "name": "Take Off and Redo Gel Polish",
    "desc": "",
    "dur": 40,
    "cents": 5000,
    "from": false
   },
   {
    "cat": "Hair Extensions",
    "name": "Full Head of Hair Extensions",
    "desc": "",
    "dur": 120,
    "cents": 65000,
    "from": true
   },
   {
    "cat": "Hair Extensions",
    "name": "Hair Extension Removal",
    "desc": "",
    "dur": 60,
    "cents": 6000,
    "from": true
   },
   {
    "cat": "Facials",
    "name": "Regular Cleanse Facial",
    "desc": "",
    "dur": 30,
    "cents": 4500,
    "from": false
   },
   {
    "cat": "Facials",
    "name": "New Korean Facial",
    "desc": "",
    "dur": 45,
    "cents": 6000,
    "from": false
   },
   {
    "cat": "Facials",
    "name": "Face Bleach",
    "desc": "",
    "dur": 20,
    "cents": 3500,
    "from": false
   },
   {
    "cat": "Lash Extensions",
    "name": "Lash Infill",
    "desc": "",
    "dur": 25,
    "cents": 4000,
    "from": false
   },
   {
    "cat": "Lash Extensions",
    "name": "Hybrid Set",
    "desc": "",
    "dur": 60,
    "cents": 8900,
    "from": false
   },
   {
    "cat": "Lash Extensions",
    "name": "Lash Removal",
    "desc": "",
    "dur": 15,
    "cents": 2000,
    "from": true
   },
   {
    "cat": "Waxing Services",
    "name": "First Time Brazilian Wax",
    "desc": "",
    "dur": 20,
    "cents": 5500,
    "from": false
   },
   {
    "cat": "Waxing Services",
    "name": "Half Legs Wax",
    "desc": "",
    "dur": 15,
    "cents": 2500,
    "from": false
   },
   {
    "cat": "Waxing Services",
    "name": "Bikini Wax + Half Leg",
    "desc": "",
    "dur": 30,
    "cents": 5000,
    "from": false
   },
   {
    "cat": "Waxing Services",
    "name": "Brazilian Wax + Full Leg",
    "desc": "",
    "dur": 40,
    "cents": 8900,
    "from": false
   },
   {
    "cat": "Highlights and Colour Services",
    "name": "Half Head of Foils + Toner",
    "desc": "",
    "dur": 120,
    "cents": 14000,
    "from": true
   },
   {
    "cat": "Highlights and Colour Services",
    "name": "8 Foils + Toner (Any Length)",
    "desc": "",
    "dur": 50,
    "cents": 9900,
    "from": false
   },
   {
    "cat": "Highlights and Colour Services",
    "name": "Balayage (Any Length)",
    "desc": "",
    "dur": 165,
    "cents": 25000,
    "from": false
   },
   {
    "cat": "Highlights and Colour Services",
    "name": "Bleach and Toner",
    "desc": "",
    "dur": 90,
    "cents": 15000,
    "from": true
   },
   {
    "cat": "Eyebrows & Eyelashes",
    "name": "Eyelash Lift",
    "desc": "",
    "dur": 50,
    "cents": 6500,
    "from": false
   }
  ]
 },
 {
  "key": "legacy-barbershop-c200ba5d81",
  "name": "Legacy Barbershop",
  "address": "71 Ward Street, Hamilton Central",
  "type": "Barbershop",
  "hours": [
   {
    "from": "09:00",
    "to": "18:00"
   },
   {
    "from": "09:00",
    "to": "18:00"
   },
   {
    "from": "09:00",
    "to": "18:00"
   },
   {
    "from": "09:00",
    "to": "21:00"
   },
   {
    "from": "09:00",
    "to": "21:00"
   },
   {
    "from": "09:00",
    "to": "18:00"
   },
   null
  ],
  "team": [
   {
    "name": "Dylan",
    "role": "Senior Barber"
   },
   {
    "name": "Justin",
    "role": "Senior Barber"
   },
   {
    "name": "Tama",
    "role": "Senior Barber"
   },
   {
    "name": "Taine",
    "role": "Senior Barber"
   },
   {
    "name": "Corom",
    "role": "Senior Barber"
   }
  ],
  "cats": [
   "Signature Combo",
   "Style Haircut",
   "0 Fades",
   "Razor Fades",
   "Taper Fades",
   "Beards",
   "Children"
  ],
  "services": [
   {
    "cat": "Signature Combo",
    "name": "Combo: Any Fade + Beard Trim (Full)",
    "desc": "",
    "dur": 60,
    "cents": 6000,
    "from": false
   },
   {
    "cat": "Style Haircut",
    "name": "Style Haircut: Mens - 17 yrs +",
    "desc": "",
    "dur": 30,
    "cents": 3500,
    "from": false
   },
   {
    "cat": "0 Fades",
    "name": "0 Fade: Mens - 17 yrs +",
    "desc": "",
    "dur": 45,
    "cents": 4000,
    "from": false
   },
   {
    "cat": "Razor Fades",
    "name": "Razor Fade: Mens - 17 yrs +",
    "desc": "",
    "dur": 45,
    "cents": 4500,
    "from": false
   },
   {
    "cat": "Taper Fades",
    "name": "Taper Fade",
    "desc": "",
    "dur": 30,
    "cents": 4000,
    "from": false
   },
   {
    "cat": "Beards",
    "name": "Beard Trim (Full)",
    "desc": "",
    "dur": 15,
    "cents": 2500,
    "from": false
   },
   {
    "cat": "Children",
    "name": "0 Fade: Boys - at School (Student)",
    "desc": "",
    "dur": 45,
    "cents": 3500,
    "from": false
   },
   {
    "cat": "Children",
    "name": "Style Haircut: Boys - at School (Student)",
    "desc": "",
    "dur": 30,
    "cents": 3000,
    "from": false
   }
  ]
 },
 {
  "key": "paris-hair-beauty-e5e9c77c1a",
  "name": "Pari's Hair and Beauty Salon",
  "address": "New Nawton shops, corner of Grandview Road and Hyde Avenue, Nawton",
  "type": "Hair & Beauty Salon",
  "hours": [
   {
    "from": "09:00",
    "to": "18:00"
   },
   {
    "from": "09:00",
    "to": "18:00"
   },
   {
    "from": "09:00",
    "to": "19:00"
   },
   {
    "from": "09:00",
    "to": "19:00"
   },
   {
    "from": "09:00",
    "to": "19:00"
   },
   {
    "from": "09:00",
    "to": "19:00"
   },
   {
    "from": "10:00",
    "to": "17:00"
   }
  ],
  "team": [
   {
    "name": "Gunjan",
    "role": "Hair Dresser & Beautician"
   },
   {
    "name": "Hasandeep",
    "role": "Beautician"
   },
   {
    "name": "Preety",
    "role": "Beautician"
   },
   {
    "name": "Pari",
    "role": "Hair Dresser/Beautician"
   }
  ],
  "cats": [
   "Piercing",
   "Laser Hair Removel",
   "Hair Services",
   "Henna",
   "Acrylic Nails",
   "Nails",
   "Hair styles",
   "Facial",
   "Eyelashes",
   "Eyelashes extension",
   "Threading/waxing",
   "Waxing"
  ],
  "services": [
   {
    "cat": "Piercing",
    "name": "Ear Piercing",
    "desc": "",
    "dur": 15,
    "cents": 4500,
    "from": true
   },
   {
    "cat": "Laser Hair Removel",
    "name": "full Legs",
    "desc": "",
    "dur": 30,
    "cents": 7500,
    "from": false
   },
   {
    "cat": "Laser Hair Removel",
    "name": "Full Arms Laser",
    "desc": "",
    "dur": 30,
    "cents": 6500,
    "from": false
   },
   {
    "cat": "Laser Hair Removel",
    "name": "Under Arms Hair Removel",
    "desc": "",
    "dur": 20,
    "cents": 3900,
    "from": false
   },
   {
    "cat": "Hair Services",
    "name": "Women cut",
    "desc": "",
    "dur": 25,
    "cents": 3800,
    "from": true
   },
   {
    "cat": "Hair Services",
    "name": "Mens Cut",
    "desc": "",
    "dur": 20,
    "cents": 2000,
    "from": false
   },
   {
    "cat": "Hair Services",
    "name": "Child Cut",
    "desc": "",
    "dur": 20,
    "cents": 3000,
    "from": false
   },
   {
    "cat": "Hair Services",
    "name": "Blow wave",
    "desc": "",
    "dur": 20,
    "cents": 3500,
    "from": true
   },
   {
    "cat": "Hair Services",
    "name": "10 Minutes Colour Wash",
    "desc": "",
    "dur": 20,
    "cents": 4000,
    "from": true
   },
   {
    "cat": "Hair Services",
    "name": "Toner",
    "desc": "",
    "dur": 30,
    "cents": 6500,
    "from": true
   },
   {
    "cat": "Hair Services",
    "name": "Full Colour",
    "desc": "",
    "dur": 60,
    "cents": 8900,
    "from": true
   },
   {
    "cat": "Hair Services",
    "name": "Balayage /Ombre",
    "desc": "",
    "dur": 60,
    "cents": 12900,
    "from": true
   },
   {
    "cat": "Hair Services",
    "name": "Full Head Foils",
    "desc": "",
    "dur": 60,
    "cents": 11000,
    "from": true
   },
   {
    "cat": "Hair Services",
    "name": "Hair Treatment/Spa",
    "desc": "",
    "dur": 60,
    "cents": 7900,
    "from": true
   },
   {
    "cat": "Hair Services",
    "name": "Botox",
    "desc": "",
    "dur": 90,
    "cents": 9900,
    "from": true
   },
   {
    "cat": "Hair Services",
    "name": "Original Hair repair Keratin",
    "desc": "",
    "dur": 90,
    "cents": 13000,
    "from": true
   },
   {
    "cat": "Hair Services",
    "name": "Nano Plastic Keratin",
    "desc": "",
    "dur": 120,
    "cents": 25000,
    "from": true
   },
   {
    "cat": "Hair Services",
    "name": "Hair Extensions",
    "desc": "",
    "dur": 120,
    "cents": 79900,
    "from": true
   },
   {
    "cat": "Henna",
    "name": "Eyebrows Henna",
    "desc": "",
    "dur": 20,
    "cents": 5500,
    "from": false
   },
   {
    "cat": "Acrylic Nails",
    "name": "Acrlic backfill",
    "desc": "",
    "dur": 30,
    "cents": 3000,
    "from": false
   },
   {
    "cat": "Nails",
    "name": "Manicure+shellac polish/french",
    "desc": "",
    "dur": 45,
    "cents": 6000,
    "from": true
   },
   {
    "cat": "Nails",
    "name": "Manicure+Pedicure+shellac",
    "desc": "",
    "dur": 60,
    "cents": 9900,
    "from": false
   },
   {
    "cat": "Hair styles",
    "name": "Hair Up",
    "desc": "",
    "dur": 30,
    "cents": 4500,
    "from": true
   },
   {
    "cat": "Facial",
    "name": "Korean Glow Facial",
    "desc": "",
    "dur": 60,
    "cents": 9900,
    "from": false
   },
   {
    "cat": "Facial",
    "name": "Korean Glass Glow Facial",
    "desc": "",
    "dur": 90,
    "cents": 13900,
    "from": false
   },
   {
    "cat": "Facial",
    "name": "Derma plannig",
    "desc": "",
    "dur": 60,
    "cents": 7900,
    "from": false
   },
   {
    "cat": "Eyelashes",
    "name": "Eyelash Lift",
    "desc": "",
    "dur": 40,
    "cents": 7900,
    "from": false
   },
   {
    "cat": "Eyelashes",
    "name": "Eyelash Perm",
    "desc": "",
    "dur": 40,
    "cents": 5900,
    "from": false
   },
   {
    "cat": "Eyelashes",
    "name": "EyelashTint",
    "desc": "",
    "dur": 15,
    "cents": 2200,
    "from": false
   },
   {
    "cat": "Eyelashes",
    "name": "Tint Eyebrow+Eyelash+Shape",
    "desc": "",
    "dur": 15,
    "cents": 4900,
    "from": false
   },
   {
    "cat": "Eyelashes extension",
    "name": "Natural volume",
    "desc": "",
    "dur": 60,
    "cents": 11000,
    "from": false
   },
   {
    "cat": "Eyelashes extension",
    "name": "Eyelash Extensions Remove",
    "desc": "",
    "dur": 15,
    "cents": 2000,
    "from": false
   },
   {
    "cat": "Threading/waxing",
    "name": "Eyebrows Shape",
    "desc": "",
    "dur": 5,
    "cents": 1300,
    "from": false
   },
   {
    "cat": "Threading/waxing",
    "name": "Threading/Waxing",
    "desc": "",
    "dur": 10,
    "cents": 2800,
    "from": false
   },
   {
    "cat": "Threading/waxing",
    "name": "Upper Lip",
    "desc": "",
    "dur": 5,
    "cents": 900,
    "from": false
   },
   {
    "cat": "Threading/waxing",
    "name": "Chin",
    "desc": "",
    "dur": 5,
    "cents": 900,
    "from": false
   },
   {
    "cat": "Waxing",
    "name": "Brazilian",
    "desc": "",
    "dur": 25,
    "cents": 5500,
    "from": false
   },
   {
    "cat": "Waxing",
    "name": "Full legs",
    "desc": "",
    "dur": 20,
    "cents": 4900,
    "from": false
   },
   {
    "cat": "Waxing",
    "name": "Full Arms",
    "desc": "",
    "dur": 15,
    "cents": 3500,
    "from": false
   },
   {
    "cat": "Waxing",
    "name": "Under arms",
    "desc": "",
    "dur": 10,
    "cents": 2000,
    "from": false
   }
  ]
 },
 {
  "key": "barber-chop-55fd289b56",
  "name": "Barber Chop Hamilton",
  "address": "24 Mill Street, Whitiora",
  "type": "Barber shop",
  "hours": null,
  "team": [],
  "cats": [
   "Haircuts",
   "Beard & Shave",
   "Grooming & Add-ons",
   "Colour & Treatments"
  ],
  "services": [
   {
    "cat": "Haircuts",
    "name": "Adult Haircut",
    "desc": "",
    "dur": 0,
    "cents": 3000,
    "from": false
   },
   {
    "cat": "Haircuts",
    "name": "Zero Fade (All Ages)",
    "desc": "",
    "dur": 0,
    "cents": 3500,
    "from": false
   },
   {
    "cat": "Haircuts",
    "name": "Razor Fade",
    "desc": "",
    "dur": 0,
    "cents": 4000,
    "from": false
   },
   {
    "cat": "Haircuts",
    "name": "Kids",
    "desc": "",
    "dur": 0,
    "cents": 2500,
    "from": false
   },
   {
    "cat": "Haircuts",
    "name": "Senior Citizen (Gold Card)",
    "desc": "",
    "dur": 0,
    "cents": 2500,
    "from": false
   },
   {
    "cat": "Haircuts",
    "name": "Flat Top",
    "desc": "",
    "dur": 0,
    "cents": 3000,
    "from": false
   },
   {
    "cat": "Beard & Shave",
    "name": "Beard Line up and Trim",
    "desc": "",
    "dur": 0,
    "cents": 2500,
    "from": false
   },
   {
    "cat": "Beard & Shave",
    "name": "Beard Bottom Line up",
    "desc": "",
    "dur": 0,
    "cents": 1500,
    "from": false
   },
   {
    "cat": "Beard & Shave",
    "name": "Beard Down Line up",
    "desc": "",
    "dur": 0,
    "cents": 1500,
    "from": false
   },
   {
    "cat": "Beard & Shave",
    "name": "Clean Shave",
    "desc": "",
    "dur": 0,
    "cents": 3500,
    "from": false
   },
   {
    "cat": "Beard & Shave",
    "name": "Beard Curls",
    "desc": "",
    "dur": 0,
    "cents": 12000,
    "from": true
   },
   {
    "cat": "Beard & Shave",
    "name": "Moustache Curl",
    "desc": "",
    "dur": 0,
    "cents": 3000,
    "from": true
   },
   {
    "cat": "Grooming & Add-ons",
    "name": "Tidy up (Hair line up)",
    "desc": "Quick hairline sharpening.",
    "dur": 0,
    "cents": 1500,
    "from": false
   },
   {
    "cat": "Grooming & Add-ons",
    "name": "Facial",
    "desc": "",
    "dur": 0,
    "cents": 3500,
    "from": true
   },
   {
    "cat": "Grooming & Add-ons",
    "name": "Head Wash",
    "desc": "",
    "dur": 0,
    "cents": 1500,
    "from": false
   },
   {
    "cat": "Grooming & Add-ons",
    "name": "Threading",
    "desc": "Eyebrows, chin, upper lip and face.",
    "dur": 0,
    "cents": 1500,
    "from": true
   },
   {
    "cat": "Colour & Treatments",
    "name": "Global Hair Colour",
    "desc": "",
    "dur": 0,
    "cents": 4000,
    "from": true
   },
   {
    "cat": "Colour & Treatments",
    "name": "Hair Rebounding",
    "desc": "",
    "dur": 0,
    "cents": 12000,
    "from": true
   },
   {
    "cat": "Colour & Treatments",
    "name": "Keratin",
    "desc": "",
    "dur": 0,
    "cents": 9500,
    "from": true
   },
   {
    "cat": "Colour & Treatments",
    "name": "Hair Highlights",
    "desc": "",
    "dur": 0,
    "cents": 4500,
    "from": true
   }
  ]
 },
 {
  "key": "neon-nail-beauty-f345dcbc14",
  "name": "Neon Nail and Beauty",
  "address": "383 Grey Street, Hamilton East",
  "type": "Nail salon",
  "hours": null,
  "team": [],
  "cats": [
   "Full Set (Acrylic)",
   "Dipping Powder (SNS)",
   "In Fill",
   "OPI Lacquer Polish",
   "Gel Polish",
   "Builder Gel (BIAB)"
  ],
  "services": [
   {
    "cat": "Full Set (Acrylic)",
    "name": "Acrylic tips with OPI colour",
    "desc": "",
    "dur": 0,
    "cents": 7500,
    "from": false
   },
   {
    "cat": "Full Set (Acrylic)",
    "name": "Remove and replace acrylic",
    "desc": "",
    "dur": 0,
    "cents": 8500,
    "from": false
   },
   {
    "cat": "Full Set (Acrylic)",
    "name": "Acrylic with gel colour",
    "desc": "",
    "dur": 0,
    "cents": 8500,
    "from": false
   },
   {
    "cat": "Full Set (Acrylic)",
    "name": "Remove and replace acrylic with gel colour",
    "desc": "",
    "dur": 0,
    "cents": 9500,
    "from": false
   },
   {
    "cat": "Full Set (Acrylic)",
    "name": "Single nail repair",
    "desc": "",
    "dur": 0,
    "cents": 1500,
    "from": false
   },
   {
    "cat": "Full Set (Acrylic)",
    "name": "Remove acrylic with nail tidy",
    "desc": "",
    "dur": 0,
    "cents": 4000,
    "from": false
   },
   {
    "cat": "Dipping Powder (SNS)",
    "name": "Dipping powder on natural nails (remove and replace)",
    "desc": "",
    "dur": 0,
    "cents": 7000,
    "from": false
   },
   {
    "cat": "Dipping Powder (SNS)",
    "name": "Dipping powder with nail extensions (remove and replace)",
    "desc": "",
    "dur": 0,
    "cents": 8500,
    "from": false
   },
   {
    "cat": "Dipping Powder (SNS)",
    "name": "Dipping powder removal with nail tidy",
    "desc": "",
    "dur": 0,
    "cents": 4000,
    "from": false
   },
   {
    "cat": "In Fill",
    "name": "Acrylic infill with lacquer polish",
    "desc": "",
    "dur": 0,
    "cents": 6000,
    "from": false
   },
   {
    "cat": "In Fill",
    "name": "Acrylic infill with gel colour",
    "desc": "",
    "dur": 0,
    "cents": 7500,
    "from": false
   },
   {
    "cat": "OPI Lacquer Polish",
    "name": "Manicure",
    "desc": "",
    "dur": 0,
    "cents": 4500,
    "from": false
   },
   {
    "cat": "OPI Lacquer Polish",
    "name": "Spa pedicure",
    "desc": "",
    "dur": 0,
    "cents": 6000,
    "from": false
   },
   {
    "cat": "OPI Lacquer Polish",
    "name": "Mani and spa pedi combo",
    "desc": "",
    "dur": 0,
    "cents": 8500,
    "from": false
   },
   {
    "cat": "OPI Lacquer Polish",
    "name": "Cut, shape and polish (hands)",
    "desc": "",
    "dur": 0,
    "cents": 3500,
    "from": false
   },
   {
    "cat": "OPI Lacquer Polish",
    "name": "Cut, shape and polish (toes)",
    "desc": "",
    "dur": 0,
    "cents": 3500,
    "from": false
   },
   {
    "cat": "OPI Lacquer Polish",
    "name": "Nail cut (fingers)",
    "desc": "",
    "dur": 0,
    "cents": 2000,
    "from": false
   },
   {
    "cat": "OPI Lacquer Polish",
    "name": "Nail cut (toes)",
    "desc": "",
    "dur": 0,
    "cents": 2500,
    "from": false
   },
   {
    "cat": "OPI Lacquer Polish",
    "name": "Remove gel polish with nail tidy",
    "desc": "",
    "dur": 0,
    "cents": 3000,
    "from": false
   },
   {
    "cat": "Gel Polish",
    "name": "Gel manicure (remove and replace)",
    "desc": "",
    "dur": 0,
    "cents": 6000,
    "from": false
   },
   {
    "cat": "Gel Polish",
    "name": "Cut, shape and gel polish (hands)",
    "desc": "",
    "dur": 0,
    "cents": 5500,
    "from": false
   },
   {
    "cat": "Gel Polish",
    "name": "Spa pedicure gel (remove and replace)",
    "desc": "",
    "dur": 0,
    "cents": 7000,
    "from": false
   },
   {
    "cat": "Gel Polish",
    "name": "Cut, shape and gel polish (toes)",
    "desc": "",
    "dur": 0,
    "cents": 5000,
    "from": false
   },
   {
    "cat": "Gel Polish",
    "name": "Mani and pedi gel (remove and replace)",
    "desc": "",
    "dur": 0,
    "cents": 12000,
    "from": false
   },
   {
    "cat": "Gel Polish",
    "name": "Express mani and pedi gel",
    "desc": "",
    "dur": 0,
    "cents": 10000,
    "from": false
   },
   {
    "cat": "Gel Polish",
    "name": "OPI pedi with gel mani (remove and replace)",
    "desc": "",
    "dur": 0,
    "cents": 11000,
    "from": false
   },
   {
    "cat": "Builder Gel (BIAB)",
    "name": "Builder gel on natural nails with gel colour",
    "desc": "",
    "dur": 0,
    "cents": 7500,
    "from": false
   },
   {
    "cat": "Builder Gel (BIAB)",
    "name": "Builder gel extensions with gel colour",
    "desc": "",
    "dur": 0,
    "cents": 9000,
    "from": false
   },
   {
    "cat": "Builder Gel (BIAB)",
    "name": "Builder gel infill (natural nails)",
    "desc": "",
    "dur": 0,
    "cents": 7500,
    "from": false
   },
   {
    "cat": "Builder Gel (BIAB)",
    "name": "Builder gel infill (extensions)",
    "desc": "",
    "dur": 0,
    "cents": 8500,
    "from": false
   },
   {
    "cat": "Builder Gel (BIAB)",
    "name": "Remove builder gel with nail tidy",
    "desc": "",
    "dur": 0,
    "cents": 4000,
    "from": false
   }
  ]
 },
 {
  "key": "little-hair-co-be6a057040",
  "name": "Little Hair Co",
  "address": "24 Corrin Street, Melville",
  "type": "Hair salon",
  "hours": null,
  "team": [
   {
    "name": "Sophie",
    "role": "Stylist"
   },
   {
    "name": "Jadey",
    "role": "Stylist"
   }
  ],
  "cats": [
   "Balayage",
   "Foils",
   "Colour",
   "New Clients",
   "Treatments",
   "Cuts and Styling",
   "Lakmé Aura Smoothing System"
  ],
  "services": [
   {
    "cat": "Balayage",
    "name": "First time balayage with cut",
    "desc": "Custom full-head balayage, toner, Cor.Restore treatment, cut, blowdry and style. Consult or photos needed first.",
    "dur": 210,
    "cents": 51100,
    "from": false
   },
   {
    "cat": "Balayage",
    "name": "First time balayage, no cut",
    "desc": "",
    "dur": 195,
    "cents": 49100,
    "from": false
   },
   {
    "cat": "Balayage",
    "name": "Partial balayage refresh with cut",
    "desc": "For existing LHC balayage clients.",
    "dur": 180,
    "cents": 41900,
    "from": false
   },
   {
    "cat": "Balayage",
    "name": "Partial balayage refresh, no cut",
    "desc": "",
    "dur": 165,
    "cents": 39900,
    "from": false
   },
   {
    "cat": "Balayage",
    "name": "Full balayage refresh with cut",
    "desc": "",
    "dur": 195,
    "cents": 46900,
    "from": false
   },
   {
    "cat": "Balayage",
    "name": "Full balayage refresh, no cut",
    "desc": "",
    "dur": 180,
    "cents": 44900,
    "from": false
   },
   {
    "cat": "Balayage",
    "name": "Balayage (9-12 week regrowth) + toner + blowdry",
    "desc": "For clients whose last colour was 9-12 weeks ago; price varies with product and time.",
    "dur": 150,
    "cents": 34000,
    "from": false
   },
   {
    "cat": "Foils",
    "name": "1/4 head foils + toner, cut + blowdry",
    "desc": "",
    "dur": 180,
    "cents": 33000,
    "from": false
   },
   {
    "cat": "Foils",
    "name": "1/4 head foils + toner + blowdry",
    "desc": "",
    "dur": 150,
    "cents": 26000,
    "from": false
   },
   {
    "cat": "Foils",
    "name": "1/2 head foils + toner, cut + blowdry",
    "desc": "",
    "dur": 180,
    "cents": 39500,
    "from": false
   },
   {
    "cat": "Foils",
    "name": "1/2 head foils + toner + blowdry",
    "desc": "",
    "dur": 150,
    "cents": 32500,
    "from": false
   },
   {
    "cat": "Foils",
    "name": "Full head foils + toner, cut + blowdry",
    "desc": "",
    "dur": 195,
    "cents": 46000,
    "from": false
   },
   {
    "cat": "Foils",
    "name": "Full head foils + toner + blowdry",
    "desc": "",
    "dur": 165,
    "cents": 39000,
    "from": false
   },
   {
    "cat": "Foils",
    "name": "Bleach + tone + cut + blowdry",
    "desc": "",
    "dur": 150,
    "cents": 15000,
    "from": false
   },
   {
    "cat": "Foils",
    "name": "Bleach + tone + blowdry",
    "desc": "",
    "dur": 135,
    "cents": 24000,
    "from": false
   },
   {
    "cat": "Colour",
    "name": "Regrowth colour + blowdry",
    "desc": "",
    "dur": 105,
    "cents": 18000,
    "from": false
   },
   {
    "cat": "Colour",
    "name": "Regrowth colour + cut + blowdry",
    "desc": "",
    "dur": 120,
    "cents": 24500,
    "from": true
   },
   {
    "cat": "Colour",
    "name": "All over colour, short hair + cut + blowdry",
    "desc": "",
    "dur": 150,
    "cents": 28500,
    "from": false
   },
   {
    "cat": "Colour",
    "name": "All over colour, medium + cut + blowdry",
    "desc": "",
    "dur": 150,
    "cents": 30800,
    "from": true
   },
   {
    "cat": "Colour",
    "name": "All over colour, long hair + cut + blowdry",
    "desc": "",
    "dur": 150,
    "cents": 36500,
    "from": true
   },
   {
    "cat": "Colour",
    "name": "All over colour, short hair + blowdry",
    "desc": "",
    "dur": 135,
    "cents": 22000,
    "from": false
   },
   {
    "cat": "Colour",
    "name": "All over colour, medium hair + blowdry",
    "desc": "",
    "dur": 135,
    "cents": 27500,
    "from": false
   },
   {
    "cat": "Colour",
    "name": "All over colour, long hair + blowdry",
    "desc": "",
    "dur": 140,
    "cents": 26500,
    "from": false
   },
   {
    "cat": "Colour",
    "name": "Colour refresh + cut, blowdry and style",
    "desc": "Toning service with colour lock treatment; does not lighten.",
    "dur": 75,
    "cents": 23000,
    "from": false
   },
   {
    "cat": "Colour",
    "name": "Colour refresh + blowwave and style",
    "desc": "Toning service with colour lock treatment; does not lighten.",
    "dur": 60,
    "cents": 16000,
    "from": false
   },
   {
    "cat": "New Clients",
    "name": "Consultation",
    "desc": "For big changes, complex colour history or if unsure what you want.",
    "dur": 15,
    "cents": 1500,
    "from": false
   },
   {
    "cat": "New Clients",
    "name": "New client consultation and blowout",
    "desc": "Colour and cut consultation, then wash, head massage, blowout and styling.",
    "dur": 60,
    "cents": 4000,
    "from": false
   },
   {
    "cat": "Treatments",
    "name": "COR Restore (add-on)",
    "desc": "Bond-repair add-on for any blonding or colour service.",
    "dur": 15,
    "cents": 5000,
    "from": false
   },
   {
    "cat": "Treatments",
    "name": "Tailored treatment, blowwave + style",
    "desc": "Strengthening and/or nourishing treatment with scalp massage.",
    "dur": 60,
    "cents": 11000,
    "from": false
   },
   {
    "cat": "Cuts and Styling",
    "name": "Cut + blowdry (medium-long)",
    "desc": "",
    "dur": 60,
    "cents": 11000,
    "from": false
   },
   {
    "cat": "Cuts and Styling",
    "name": "Cut + blowdry (mid length or shorter)",
    "desc": "",
    "dur": 60,
    "cents": 11000,
    "from": false
   },
   {
    "cat": "Cuts and Styling",
    "name": "Hair cut + blowdry (restyle)",
    "desc": "For major changes or full restyles.",
    "dur": 90,
    "cents": 14000,
    "from": false
   },
   {
    "cat": "Cuts and Styling",
    "name": "Short and/or clipper cut + finish",
    "desc": "",
    "dur": 30,
    "cents": 4700,
    "from": false
   },
   {
    "cat": "Cuts and Styling",
    "name": "Curly cut",
    "desc": "Enhances the natural shape of curls.",
    "dur": 60,
    "cents": 12000,
    "from": false
   },
   {
    "cat": "Cuts and Styling",
    "name": "The LHC blowout",
    "desc": "Wash, blowdry and styling.",
    "dur": 60,
    "cents": 4500,
    "from": false
   },
   {
    "cat": "Cuts and Styling",
    "name": "Hairup",
    "desc": "",
    "dur": 60,
    "cents": 12000,
    "from": false
   },
   {
    "cat": "Lakmé Aura Smoothing System",
    "name": "Aura smoothing, Excellence (short-medium)",
    "desc": "Lasts 4-6 months.",
    "dur": 210,
    "cents": 35000,
    "from": false
   },
   {
    "cat": "Lakmé Aura Smoothing System",
    "name": "Aura smoothing, Excellence (long/thick)",
    "desc": "",
    "dur": 240,
    "cents": 45000,
    "from": false
   },
   {
    "cat": "Lakmé Aura Smoothing System",
    "name": "Aura smoothing, Express (short-medium)",
    "desc": "Lasts 3-4 months.",
    "dur": 120,
    "cents": 20000,
    "from": false
   }
  ]
 },
 {
  "key": "urban-salon-669f658366",
  "name": "Urban Salon",
  "address": "Shop 27, 20 Clyde Street, Hamilton East",
  "type": "Hair & Beauty Salon",
  "hours": [
   null,
   {
    "from": "09:30",
    "to": "17:00"
   },
   {
    "from": "09:30",
    "to": "17:00"
   },
   {
    "from": "09:30",
    "to": "19:00"
   },
   {
    "from": "09:30",
    "to": "19:00"
   },
   {
    "from": "09:30",
    "to": "17:00"
   },
   {
    "from": "09:30",
    "to": "17:00"
   }
  ],
  "team": [
   {
    "name": "Raj",
    "role": "Beauty Therapist"
   },
   {
    "name": "Nadia",
    "role": "Hairdresser"
   }
  ],
  "cats": [
   "Body waxing",
   "Brow artistry",
   "Hair combos",
   "Hair colour & highlights",
   "Hair treatment",
   "Hair"
  ],
  "services": [
   {
    "cat": "Body waxing",
    "name": "Upper Lip",
    "desc": "",
    "dur": 5,
    "cents": 700,
    "from": false
   },
   {
    "cat": "Body waxing",
    "name": "Chin",
    "desc": "",
    "dur": 5,
    "cents": 700,
    "from": false
   },
   {
    "cat": "Body waxing",
    "name": "Side Face",
    "desc": "",
    "dur": 5,
    "cents": 2000,
    "from": false
   },
   {
    "cat": "Body waxing",
    "name": "Full Face",
    "desc": "",
    "dur": 10,
    "cents": 4500,
    "from": false
   },
   {
    "cat": "Body waxing",
    "name": "Under Arm",
    "desc": "",
    "dur": 10,
    "cents": 2000,
    "from": false
   },
   {
    "cat": "Body waxing",
    "name": "Half Arm",
    "desc": "",
    "dur": 10,
    "cents": 3000,
    "from": false
   },
   {
    "cat": "Body waxing",
    "name": "Full Arm",
    "desc": "",
    "dur": 20,
    "cents": 4000,
    "from": false
   },
   {
    "cat": "Body waxing",
    "name": "Half Leg",
    "desc": "",
    "dur": 15,
    "cents": 3500,
    "from": false
   },
   {
    "cat": "Body waxing",
    "name": "Full Leg",
    "desc": "",
    "dur": 25,
    "cents": 4900,
    "from": false
   },
   {
    "cat": "Body waxing",
    "name": "Brazilian",
    "desc": "",
    "dur": 15,
    "cents": 5900,
    "from": false
   },
   {
    "cat": "Body waxing",
    "name": "Brazilian + Leg Wax Combo",
    "desc": "",
    "dur": 40,
    "cents": 9900,
    "from": false
   },
   {
    "cat": "Body waxing",
    "name": "Full Body Combo",
    "desc": "",
    "dur": 60,
    "cents": 19900,
    "from": false
   },
   {
    "cat": "Brow artistry",
    "name": "Brow Threading (Wax)",
    "desc": "",
    "dur": 5,
    "cents": 1200,
    "from": false
   },
   {
    "cat": "Brow artistry",
    "name": "Brow Tint",
    "desc": "",
    "dur": 15,
    "cents": 1800,
    "from": false
   },
   {
    "cat": "Brow artistry",
    "name": "Lash Tint",
    "desc": "",
    "dur": 15,
    "cents": 2000,
    "from": false
   },
   {
    "cat": "Brow artistry",
    "name": "Brow Shape + Tint",
    "desc": "",
    "dur": 15,
    "cents": 2500,
    "from": false
   },
   {
    "cat": "Brow artistry",
    "name": "Brow Shape + Tint + Lash Tint",
    "desc": "",
    "dur": 20,
    "cents": 4500,
    "from": false
   },
   {
    "cat": "Brow artistry",
    "name": "Brow Lamination",
    "desc": "",
    "dur": 45,
    "cents": 6900,
    "from": false
   },
   {
    "cat": "Brow artistry",
    "name": "Lash Lift + Tint",
    "desc": "",
    "dur": 45,
    "cents": 7500,
    "from": false
   },
   {
    "cat": "Hair combos",
    "name": "Half Head Foil & Toner & Trim",
    "desc": "",
    "dur": 60,
    "cents": 18500,
    "from": true
   },
   {
    "cat": "Hair colour & highlights",
    "name": "Regrowth Touchup",
    "desc": "",
    "dur": 30,
    "cents": 6000,
    "from": true
   },
   {
    "cat": "Hair colour & highlights",
    "name": "Toner",
    "desc": "",
    "dur": 30,
    "cents": 5500,
    "from": true
   },
   {
    "cat": "Hair colour & highlights",
    "name": "Full Colour",
    "desc": "",
    "dur": 35,
    "cents": 8000,
    "from": true
   },
   {
    "cat": "Hair colour & highlights",
    "name": "Bleach & Toner",
    "desc": "",
    "dur": 60,
    "cents": 15900,
    "from": true
   },
   {
    "cat": "Hair colour & highlights",
    "name": "Ombre",
    "desc": "",
    "dur": 60,
    "cents": 16500,
    "from": true
   },
   {
    "cat": "Hair treatment",
    "name": "Hair Spa Treatment",
    "desc": "",
    "dur": 30,
    "cents": 4900,
    "from": true
   },
   {
    "cat": "Hair treatment",
    "name": "Anti Wrincle Treatment",
    "desc": "",
    "dur": 50,
    "cents": 9000,
    "from": false
   },
   {
    "cat": "Hair treatment",
    "name": "Keratin Smoothing treatment",
    "desc": "",
    "dur": 90,
    "cents": 18900,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Restyle",
    "desc": "",
    "dur": 30,
    "cents": 4000,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Wash & Restyle",
    "desc": "",
    "dur": 45,
    "cents": 5500,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Scissor Hair Cut",
    "desc": "",
    "dur": 30,
    "cents": 3000,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Senior Haircut",
    "desc": "",
    "dur": 30,
    "cents": 2800,
    "from": false
   },
   {
    "cat": "Hair",
    "name": "Kids Haircut",
    "desc": "",
    "dur": 30,
    "cents": 2800,
    "from": false
   },
   {
    "cat": "Hair",
    "name": "Hair Wash",
    "desc": "",
    "dur": 15,
    "cents": 2000,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Blow Wave",
    "desc": "",
    "dur": 30,
    "cents": 3500,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Shampo & Blow Wave",
    "desc": "",
    "dur": 30,
    "cents": 4900,
    "from": true
   },
   {
    "cat": "Hair",
    "name": "Hair Wash & Restyle & Blow Wave",
    "desc": "",
    "dur": 50,
    "cents": 7500,
    "from": true
   }
  ]
 },
 {
  "key": "contempo-hair-design-a3256c574f",
  "name": "Contempo Hair Design",
  "address": "Mill Street, Hamilton",
  "type": "Hair salon",
  "hours": [
   null,
   {
    "from": "08:30",
    "to": "17:30"
   },
   {
    "from": "08:30",
    "to": "17:30"
   },
   {
    "from": "09:00",
    "to": "20:00"
   },
   {
    "from": "08:30",
    "to": "17:30"
   },
   null,
   null
  ],
  "team": [
   {
    "name": "Charlene",
    "role": "Stylist"
   },
   {
    "name": "Marcus",
    "role": "Stylist"
   }
  ],
  "cats": [
   "Colour",
   "Cuts",
   "Other Services"
  ],
  "services": [
   {
    "cat": "Colour",
    "name": "Tints",
    "desc": "",
    "dur": 0,
    "cents": 11000,
    "from": true
   },
   {
    "cat": "Colour",
    "name": "Foils",
    "desc": "",
    "dur": 0,
    "cents": 15500,
    "from": true
   },
   {
    "cat": "Colour",
    "name": "Toner",
    "desc": "",
    "dur": 0,
    "cents": 5500,
    "from": true
   },
   {
    "cat": "Cuts",
    "name": "Wet Cut (Men & Women)",
    "desc": "",
    "dur": 0,
    "cents": 7000,
    "from": true
   },
   {
    "cat": "Cuts",
    "name": "Cut & Blow Wave",
    "desc": "",
    "dur": 0,
    "cents": 8500,
    "from": false
   },
   {
    "cat": "Cuts",
    "name": "Clipper Cut",
    "desc": "",
    "dur": 0,
    "cents": 4800,
    "from": false
   },
   {
    "cat": "Other Services",
    "name": "Blow Wave",
    "desc": "",
    "dur": 0,
    "cents": 5000,
    "from": true
   },
   {
    "cat": "Other Services",
    "name": "Straightening (Irons)",
    "desc": "",
    "dur": 0,
    "cents": 6000,
    "from": true
   },
   {
    "cat": "Other Services",
    "name": "Permanent Wave",
    "desc": "Includes cut and blow wave.",
    "dur": 0,
    "cents": 24500,
    "from": true
   },
   {
    "cat": "Other Services",
    "name": "Conditioning Treatments",
    "desc": "",
    "dur": 0,
    "cents": 4000,
    "from": true
   }
  ]
 }
];

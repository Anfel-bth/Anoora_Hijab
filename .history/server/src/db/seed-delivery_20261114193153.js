import "dotenv/config";
import pool from "../config/db.js";

// PLACEHOLDER values for development. Replace with your real prices.
const DEFAULT_HOME_FEE = 600; // DA, delivery to the customer's address
const DEFAULT_DESK_FEE = 400; // DA, delivery to a desk / office pickup point
const FREE_DELIVERY_THRESHOLD = 5000; // DA, 0 means "never free"

// The 58 wilayas. The code is the position in the list (1 = Adrar ... 58 = In Guezzam)
const wilayas = [
  "Adrar",
  "Chlef",
  "Laghouat",
  "Oum El Bouaghi",
  "Batna",
  "Béjaïa",
  "Biskra",
  "Béchar",
  "Blida",
  "Bouira",
  "Tamanrasset",
  "Tébessa",
  "Tlemcen",
  "Tiaret",
  "Tizi Ouzou",
  "Algiers",
  "Djelfa",
  "Jijel",
  "Sétif",
  "Saïda",
  "Skikda",
  "Sidi Bel Abbès",
  "Annaba",
  "Guelma",
  "Constantine",
  "Médéa",
  "Mostaganem",
  "M'Sila",
  "Mascara",
  "Ouargla",
  "Oran",
  "El Bayadh",
  "Illizi",
  "Bordj Bou Arréridj",
  "Boumerdès",
  "El Tarf",
  "Tindouf",
  "Tissemsilt",
  "El Oued",
  "Khenchela",
  "Souk Ahras",
  "Tipaza",
  "Mila",
  "Aïn Defla",
  "Naâma",
  "Aïn Témouchent",
  "Ghardaïa",
  "Relizane",
  "El M'Ghair",
  "El Menia",
  "Ouled Djellal",
  "Bordj Badji Mokhtar",
  "Béni Abbès",
  "Timimoun",
  "Touggourt",
  "Djanet",
  "In Salah",
  "In Guezzam",
];

async function seedDelivery() {
  try {
    for (let i = 0; i < wilayas.length; i++) {
      // DO NOTHING: running this again never overwrites fees you changed later
      await pool.query(
        `INSERT INTO delivery_rates (wilaya_code, wilaya_name, home_fee, desk_fee)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (wilaya_code) DO NOTHING`,
        [i + 1, wilayas[i], DEFAULT_HOME_FEE, DEFAULT_DESK_FEE],
      );
    }

    await pool.query(
      `INSERT INTO settings (key, value)
       VALUES ('free_delivery_threshold', $1)
       ON CONFLICT (key) DO NOTHING`,
      [String(FREE_DELIVERY_THRESHOLD)],
    );

    const { rows } = await pool.query(
      "SELECT COUNT(*)::int AS wilayas FROM delivery_rates",
    );
    console.log("Delivery seed complete:", rows[0]);
  } catch (err) {
    console.error("Delivery seed failed:", err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seedDelivery();

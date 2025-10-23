import { query } from './postgres';

export async function initializeDatabase() {
  try {
    console.log('Initializing database tables...');

    // Users table
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        phone VARCHAR(20),
        role VARCHAR(50) DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Medicines table
    await query(`
      CREATE TABLE IF NOT EXISTS medicines (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(500) NOT NULL,
        description TEXT,
        category VARCHAR(100),
        manufacturer VARCHAR(255),
        requires_prescription BOOLEAN DEFAULT FALSE,
        image_url TEXT,
        salt_composition TEXT,
        usage_instructions TEXT,
        side_effects TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Medicine variants table (for different pack sizes)
    await query(`
      CREATE TABLE IF NOT EXISTS medicine_variants (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        medicine_id UUID REFERENCES medicines(id) ON DELETE CASCADE,
        variant_name VARCHAR(255) NOT NULL,
        pack_size VARCHAR(100),
        unit VARCHAR(50),
        price DECIMAL(10, 2) NOT NULL,
        mrp DECIMAL(10, 2),
        discount_percent DECIMAL(5, 2) DEFAULT 0,
        stock INTEGER DEFAULT 0,
        is_available BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Medicine alternatives table (generic and branded alternatives)
    await query(`
      CREATE TABLE IF NOT EXISTS medicine_alternatives (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        medicine_id UUID REFERENCES medicines(id) ON DELETE CASCADE,
        alternative_id UUID REFERENCES medicines(id) ON DELETE CASCADE,
        alternative_type VARCHAR(50) CHECK (alternative_type IN ('generic', 'branded')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Cart table
    await query(`
      CREATE TABLE IF NOT EXISTS cart (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        variant_id UUID REFERENCES medicine_variants(id) ON DELETE CASCADE,
        quantity INTEGER DEFAULT 1,
        prescription_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, variant_id)
      )
    `);

    // Orders table
    await query(`
      CREATE TABLE IF NOT EXISTS orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        total_amount DECIMAL(10, 2) NOT NULL,
        status VARCHAR(50) DEFAULT 'pending',
        payment_method VARCHAR(50),
        payment_status VARCHAR(50) DEFAULT 'pending',
        delivery_address TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Order items table
    await query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
        variant_id UUID REFERENCES medicine_variants(id),
        quantity INTEGER NOT NULL,
        price DECIMAL(10, 2) NOT NULL,
        prescription_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Database tables initialized successfully');
    return { success: true };
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
}

export async function seedDatabase() {
  try {
    console.log('Seeding database with sample data...');

    // Check if data already exists
    const existing = await query('SELECT COUNT(*) as count FROM medicines');
    if (parseInt(existing.rows[0].count) > 0) {
      console.log('Database already seeded');
      return { success: true, message: 'Already seeded' };
    }

    // Create admin user
    await query(
      `INSERT INTO users (email, password, name, role) 
       VALUES ($1, $2, $3, $4) 
       ON CONFLICT (email) DO NOTHING`,
      ['admin@onemedi.com', '$2a$10$rH8qO.VPqQHQTy4fWVz0zOGZQvGVJQZ5LFqG3qVfY5qYqVfY5qYqV', 'Admin User', 'admin']
    );

    // Sample medicines data
    const medicines = [
      {
        name: 'Paracetamol',
        description: 'Used to treat mild to moderate pain and fever',
        category: 'Pain Relief',
        manufacturer: 'Generic Pharma',
        requires_prescription: false,
        image_url: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500',
        salt_composition: 'Paracetamol (500mg)',
        usage_instructions: 'Take 1-2 tablets every 4-6 hours as needed',
        side_effects: 'Rare: Allergic reactions, liver damage with overdose'
      },
      {
        name: 'Crocin',
        description: 'Provides fast and effective relief from fever and pain',
        category: 'Pain Relief',
        manufacturer: 'GlaxoSmithKline',
        requires_prescription: false,
        image_url: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=500',
        salt_composition: 'Paracetamol (500mg)',
        usage_instructions: 'Take 1-2 tablets every 4-6 hours as needed',
        side_effects: 'Rare: Allergic reactions'
      },
      {
        name: 'Azithromycin',
        description: 'Antibiotic used to treat various bacterial infections',
        category: 'Antibiotics',
        manufacturer: 'Cipla Ltd',
        requires_prescription: true,
        image_url: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=500',
        salt_composition: 'Azithromycin (500mg)',
        usage_instructions: 'Take as prescribed by your doctor',
        side_effects: 'Nausea, diarrhea, abdominal pain'
      },
      {
        name: 'Amoxicillin',
        description: 'Penicillin antibiotic that fights bacteria',
        category: 'Antibiotics',
        manufacturer: 'Sun Pharma',
        requires_prescription: true,
        image_url: 'https://images.unsplash.com/photo-1585435557343-3b092031a831?w=500',
        salt_composition: 'Amoxicillin (500mg)',
        usage_instructions: 'Take every 8 hours as prescribed',
        side_effects: 'Diarrhea, nausea, skin rash'
      },
      {
        name: 'Cetirizine',
        description: 'Antihistamine used to relieve allergy symptoms',
        category: 'Allergy',
        manufacturer: 'Dr. Reddys',
        requires_prescription: false,
        image_url: 'https://images.unsplash.com/photo-1550572017-4a6d2676748a?w=500',
        salt_composition: 'Cetirizine Hydrochloride (10mg)',
        usage_instructions: 'One tablet daily, preferably in the evening',
        side_effects: 'Drowsiness, dry mouth, fatigue'
      },
      {
        name: 'Allegra',
        description: 'Fast-acting allergy relief medication',
        category: 'Allergy',
        manufacturer: 'Sanofi',
        requires_prescription: false,
        image_url: 'https://images.unsplash.com/photo-1631549916768-4119b2e5f926?w=500',
        salt_composition: 'Fexofenadine (120mg)',
        usage_instructions: 'One tablet daily with water',
        side_effects: 'Headache, dizziness, nausea'
      },
      {
        name: 'Omeprazole',
        description: 'Treats heartburn and stomach acid problems',
        category: 'Digestive Health',
        manufacturer: 'AstraZeneca',
        requires_prescription: false,
        image_url: 'https://images.unsplash.com/photo-1607619056574-7b8d3ee536b2?w=500',
        salt_composition: 'Omeprazole (20mg)',
        usage_instructions: 'One capsule before breakfast',
        side_effects: 'Headache, stomach pain, nausea'
      },
      {
        name: 'Pantoprazole',
        description: 'Reduces stomach acid and treats GERD',
        category: 'Digestive Health',
        manufacturer: 'Lupin',
        requires_prescription: false,
        image_url: 'https://images.unsplash.com/photo-1628771065518-0d82f1938462?w=500',
        salt_composition: 'Pantoprazole (40mg)',
        usage_instructions: 'One tablet 30 minutes before meal',
        side_effects: 'Diarrhea, headache, dizziness'
      }
    ];

    for (const med of medicines) {
      const result = await query(
        `INSERT INTO medicines (name, description, category, manufacturer, requires_prescription, image_url, salt_composition, usage_instructions, side_effects)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id`,
        [med.name, med.description, med.category, med.manufacturer, med.requires_prescription, med.image_url, med.salt_composition, med.usage_instructions, med.side_effects]
      );

      const medicineId = result.rows[0].id;

      // Add variants for each medicine
      const variants = [
        { variant_name: 'Strip of 10 tablets', pack_size: '10', unit: 'tablets', price: 45, mrp: 50, discount_percent: 10, stock: 100 },
        { variant_name: 'Strip of 15 tablets', pack_size: '15', unit: 'tablets', price: 63, mrp: 75, discount_percent: 16, stock: 80 },
        { variant_name: 'Bottle of 30 tablets', pack_size: '30', unit: 'tablets', price: 120, mrp: 150, discount_percent: 20, stock: 50 }
      ];

      for (const variant of variants) {
        await query(
          `INSERT INTO medicine_variants (medicine_id, variant_name, pack_size, unit, price, mrp, discount_percent, stock, is_available)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [medicineId, variant.variant_name, variant.pack_size, variant.unit, variant.price, variant.mrp, variant.discount_percent, variant.stock, true]
        );
      }
    }

    // Add some alternative relationships
    const paracetamolId = await query(`SELECT id FROM medicines WHERE name = 'Paracetamol'`);
    const crocinId = await query(`SELECT id FROM medicines WHERE name = 'Crocin'`);
    
    if (paracetamolId.rows[0] && crocinId.rows[0]) {
      // Paracetamol is generic alternative to Crocin (branded)
      await query(
        `INSERT INTO medicine_alternatives (medicine_id, alternative_id, alternative_type)
         VALUES ($1, $2, $3)`,
        [crocinId.rows[0].id, paracetamolId.rows[0].id, 'generic']
      );
      
      // Crocin is branded alternative to Paracetamol
      await query(
        `INSERT INTO medicine_alternatives (medicine_id, alternative_id, alternative_type)
         VALUES ($1, $2, $3)`,
        [paracetamolId.rows[0].id, crocinId.rows[0].id, 'branded']
      );
    }

    console.log('Database seeded successfully');
    return { success: true };
  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
}

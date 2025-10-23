import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/postgres';
import { initializeDatabase, seedDatabase } from '@/lib/initDb';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Initialize database on first request
let dbInitialized = false;

async function ensureDbInitialized() {
  if (!dbInitialized) {
    try {
      await initializeDatabase();
      await seedDatabase();
      dbInitialized = true;
      console.log('Database initialized and seeded');
    } catch (error) {
      console.error('Failed to initialize database:', error);
    }
  }
}

// Helper function to parse request path
function getPath(request: NextRequest): string {
  const url = new URL(request.url);
  const path = url.pathname.replace('/api', '') || '/';
  return path;
}

// Helper to verify JWT token
function verifyToken(request: NextRequest): any {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  
  const token = authHeader.substring(7);
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    return decoded;
  } catch (error) {
    return null;
  }
}

export async function GET(request: NextRequest) {
  await ensureDbInitialized();
  
  const path = getPath(request);
  const { searchParams } = new URL(request.url);

  try {
    // Health check
    if (path === '/' || path === '') {
      return NextResponse.json({ 
        status: 'ok', 
        message: 'ONE MEDI API is running',
        timestamp: new Date().toISOString()
      });
    }

    // Get all medicines with optional filters
    if (path === '/medicines') {
      const category = searchParams.get('category');
      const search = searchParams.get('search');
      const prescription = searchParams.get('prescription');

      let queryText = `
        SELECT DISTINCT m.*, 
          json_agg(DISTINCT jsonb_build_object(
            'id', mv.id,
            'variant_name', mv.variant_name,
            'pack_size', mv.pack_size,
            'unit', mv.unit,
            'price', mv.price,
            'mrp', mv.mrp,
            'discount_percent', mv.discount_percent,
            'stock', mv.stock,
            'is_available', mv.is_available
          ) ORDER BY mv.price) as variants
        FROM medicines m
        LEFT JOIN medicine_variants mv ON m.id = mv.medicine_id
        WHERE m.is_active = true
      `;

      const params: any[] = [];
      let paramCount = 1;

      if (category) {
        queryText += ` AND m.category = $${paramCount}`;
        params.push(category);
        paramCount++;
      }

      if (search) {
        queryText += ` AND (m.name ILIKE $${paramCount} OR m.description ILIKE $${paramCount})`;
        params.push(`%${search}%`);
        paramCount++;
      }

      if (prescription === 'true') {
        queryText += ` AND m.requires_prescription = true`;
      } else if (prescription === 'false') {
        queryText += ` AND m.requires_prescription = false`;
      }

      queryText += ` GROUP BY m.id ORDER BY m.name`;

      const result = await query(queryText, params);
      return NextResponse.json({ medicines: result.rows });
    }

    // Get single medicine with details, variants, and alternatives
    if (path.startsWith('/medicines/') && path.split('/').length === 3) {
      const medicineId = path.split('/')[2];

      // Get medicine with variants
      const medicineResult = await query(
        `SELECT m.*, 
          json_agg(DISTINCT jsonb_build_object(
            'id', mv.id,
            'variant_name', mv.variant_name,
            'pack_size', mv.pack_size,
            'unit', mv.unit,
            'price', mv.price,
            'mrp', mv.mrp,
            'discount_percent', mv.discount_percent,
            'stock', mv.stock,
            'is_available', mv.is_available
          ) ORDER BY mv.price) as variants
        FROM medicines m
        LEFT JOIN medicine_variants mv ON m.id = mv.medicine_id
        WHERE m.id = $1 AND m.is_active = true
        GROUP BY m.id`,
        [medicineId]
      );

      if (medicineResult.rows.length === 0) {
        return NextResponse.json({ error: 'Medicine not found' }, { status: 404 });
      }

      const medicine = medicineResult.rows[0];

      // Get alternatives
      const alternativesResult = await query(
        `SELECT m.*, ma.alternative_type,
          json_agg(DISTINCT jsonb_build_object(
            'id', mv.id,
            'variant_name', mv.variant_name,
            'price', mv.price,
            'mrp', mv.mrp,
            'discount_percent', mv.discount_percent
          )) as variants
        FROM medicine_alternatives ma
        JOIN medicines m ON ma.alternative_id = m.id
        LEFT JOIN medicine_variants mv ON m.id = mv.medicine_id
        WHERE ma.medicine_id = $1 AND m.is_active = true
        GROUP BY m.id, ma.alternative_type
        ORDER BY ma.alternative_type, m.name`,
        [medicineId]
      );

      medicine.alternatives = {
        generic: alternativesResult.rows.filter(a => a.alternative_type === 'generic'),
        branded: alternativesResult.rows.filter(a => a.alternative_type === 'branded')
      };

      return NextResponse.json({ medicine });
    }

    // Get medicine categories
    if (path === '/categories') {
      const result = await query(
        `SELECT DISTINCT category, COUNT(*) as count 
         FROM medicines 
         WHERE is_active = true AND category IS NOT NULL
         GROUP BY category 
         ORDER BY category`
      );
      return NextResponse.json({ categories: result.rows });
    }

    // Get cart
    if (path === '/cart') {
      const userId = searchParams.get('userId');
      if (!userId) {
        return NextResponse.json({ error: 'User ID required' }, { status: 400 });
      }

      const result = await query(
        `SELECT c.*, 
          m.name as medicine_name,
          m.image_url as medicine_image,
          m.manufacturer,
          m.requires_prescription,
          mv.variant_name,
          mv.price,
          mv.mrp,
          mv.discount_percent,
          mv.pack_size,
          mv.unit,
          (mv.price * c.quantity) as total_price
        FROM cart c
        JOIN medicine_variants mv ON c.variant_id = mv.id
        JOIN medicines m ON mv.medicine_id = m.id
        WHERE c.user_id = $1
        ORDER BY c.created_at DESC`,
        [userId]
      );

      const cartTotal = result.rows.reduce((sum, item) => sum + parseFloat(item.total_price), 0);

      return NextResponse.json({ 
        cart: result.rows,
        total: cartTotal,
        itemCount: result.rows.length
      });
    }

    // Get orders for user
    if (path === '/orders') {
      const userId = searchParams.get('userId');
      if (!userId) {
        return NextResponse.json({ error: 'User ID required' }, { status: 400 });
      }

      const result = await query(
        `SELECT o.*, 
          json_agg(jsonb_build_object(
            'id', oi.id,
            'variant_id', oi.variant_id,
            'quantity', oi.quantity,
            'price', oi.price,
            'medicine_name', m.name,
            'variant_name', mv.variant_name
          )) as items
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.order_id
        LEFT JOIN medicine_variants mv ON oi.variant_id = mv.id
        LEFT JOIN medicines m ON mv.medicine_id = m.id
        WHERE o.user_id = $1
        GROUP BY o.id
        ORDER BY o.created_at DESC`,
        [userId]
      );

      return NextResponse.json({ orders: result.rows });
    }

    return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 });

  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  await ensureDbInitialized();
  
  const path = getPath(request);

  try {
    const body = await request.json();

    // User registration
    if (path === '/auth/register') {
      const { email, password, name, phone } = body;

      if (!email || !password || !name) {
        return NextResponse.json(
          { error: 'Email, password, and name are required' },
          { status: 400 }
        );
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      try {
        const result = await query(
          `INSERT INTO users (email, password, name, phone) 
           VALUES ($1, $2, $3, $4) 
           RETURNING id, email, name, role`,
          [email, hashedPassword, name, phone]
        );

        const user = result.rows[0];
        const token = jwt.sign(
          { userId: user.id, email: user.email, role: user.role },
          process.env.JWT_SECRET || 'secret',
          { expiresIn: '7d' }
        );

        return NextResponse.json({ user, token });
      } catch (err: any) {
        if (err.code === '23505') { // Unique violation
          return NextResponse.json(
            { error: 'Email already exists' },
            { status: 409 }
          );
        }
        throw err;
      }
    }

    // User login
    if (path === '/auth/login') {
      const { email, password } = body;

      if (!email || !password) {
        return NextResponse.json(
          { error: 'Email and password are required' },
          { status: 400 }
        );
      }

      const result = await query(
        `SELECT * FROM users WHERE email = $1`,
        [email]
      );

      if (result.rows.length === 0) {
        return NextResponse.json(
          { error: 'Invalid credentials' },
          { status: 401 }
        );
      }

      const user = result.rows[0];
      const validPassword = await bcrypt.compare(password, user.password);

      if (!validPassword) {
        return NextResponse.json(
          { error: 'Invalid credentials' },
          { status: 401 }
        );
      }

      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: '7d' }
      );

      return NextResponse.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role
        },
        token
      });
    }

    // Add to cart
    if (path === '/cart') {
      const { userId, variantId, quantity, prescriptionUrl } = body;

      if (!userId || !variantId) {
        return NextResponse.json(
          { error: 'User ID and variant ID are required' },
          { status: 400 }
        );
      }

      // Check if item already exists in cart
      const existing = await query(
        `SELECT * FROM cart WHERE user_id = $1 AND variant_id = $2`,
        [userId, variantId]
      );

      if (existing.rows.length > 0) {
        // Update quantity
        const result = await query(
          `UPDATE cart 
           SET quantity = quantity + $1, updated_at = CURRENT_TIMESTAMP
           WHERE user_id = $2 AND variant_id = $3
           RETURNING *`,
          [quantity || 1, userId, variantId]
        );
        return NextResponse.json({ cart: result.rows[0] });
      } else {
        // Add new item
        const result = await query(
          `INSERT INTO cart (user_id, variant_id, quantity, prescription_url)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [userId, variantId, quantity || 1, prescriptionUrl]
        );
        return NextResponse.json({ cart: result.rows[0] });
      }
    }

    // Create order
    if (path === '/orders') {
      const { userId, deliveryAddress, paymentMethod } = body;

      if (!userId || !deliveryAddress) {
        return NextResponse.json(
          { error: 'User ID and delivery address are required' },
          { status: 400 }
        );
      }

      // Get cart items
      const cartItems = await query(
        `SELECT c.*, mv.price
         FROM cart c
         JOIN medicine_variants mv ON c.variant_id = mv.id
         WHERE c.user_id = $1`,
        [userId]
      );

      if (cartItems.rows.length === 0) {
        return NextResponse.json(
          { error: 'Cart is empty' },
          { status: 400 }
        );
      }

      // Calculate total
      const totalAmount = cartItems.rows.reduce(
        (sum, item) => sum + (parseFloat(item.price) * item.quantity),
        0
      );

      // Create order
      const orderResult = await query(
        `INSERT INTO orders (user_id, total_amount, delivery_address, payment_method, payment_status, status)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [userId, totalAmount, deliveryAddress, paymentMethod || 'mock', 'completed', 'confirmed']
      );

      const order = orderResult.rows[0];

      // Create order items
      for (const item of cartItems.rows) {
        await query(
          `INSERT INTO order_items (order_id, variant_id, quantity, price, prescription_url)
           VALUES ($1, $2, $3, $4, $5)`,
          [order.id, item.variant_id, item.quantity, item.price, item.prescription_url]
        );
      }

      // Clear cart
      await query(`DELETE FROM cart WHERE user_id = $1`, [userId]);

      return NextResponse.json({ 
        order,
        message: 'Order placed successfully'
      });
    }

    return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 });

  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  await ensureDbInitialized();
  
  const path = getPath(request);

  try {
    const body = await request.json();

    // Update cart item quantity
    if (path.startsWith('/cart/')) {
      const cartId = path.split('/')[2];
      const { quantity } = body;

      if (quantity < 1) {
        return NextResponse.json(
          { error: 'Quantity must be at least 1' },
          { status: 400 }
        );
      }

      const result = await query(
        `UPDATE cart SET quantity = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING *`,
        [quantity, cartId]
      );

      if (result.rows.length === 0) {
        return NextResponse.json(
          { error: 'Cart item not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({ cart: result.rows[0] });
    }

    return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 });

  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  await ensureDbInitialized();
  
  const path = getPath(request);

  try {
    // Remove item from cart
    if (path.startsWith('/cart/')) {
      const cartId = path.split('/')[2];

      const result = await query(
        `DELETE FROM cart WHERE id = $1 RETURNING *`,
        [cartId]
      );

      if (result.rows.length === 0) {
        return NextResponse.json(
          { error: 'Cart item not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({ message: 'Item removed from cart' });
    }

    return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 });

  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

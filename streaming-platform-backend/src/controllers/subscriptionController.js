const db = require('../config/database');
const { successRes } = require('../utils/helpers');
const { HTTP_STATUS } = require('../utils/constants');

function addDurationToDate(start, duration) {
  const d = new Date(start.getTime());
  const normalized = String(duration || '').toLowerCase();
  if (normalized === 'monthly') {
    d.setMonth(d.getMonth() + 1);
    return d;
  }
  if (normalized === 'yearly' || normalized === 'annual' || normalized === 'annually') {
    d.setFullYear(d.getFullYear() + 1);
    return d;
  }
  // Fallback: treat unknown duration as 1 year
  d.setFullYear(d.getFullYear() + 1);
  return d;
}

function getPlans(req, res, next) {
  try {
    const plans = db.prepare(`
      SELECT id, name, price, duration, features_json AS features, limitations_json AS limitations,
             max_devices, max_quality, downloads_allowed
      FROM subscription_plans ORDER BY price
    `).all();
    const result = plans.map(p => ({
      id: p.id,
      name: p.name,
      price: p.price,
      duration: p.duration,
      features: p.features ? JSON.parse(p.features) : [],
      limitations: {
        devices: p.max_devices,
        quality: p.max_quality,
        downloads: p.downloads_allowed,
      },
    }));
    return res.json(successRes({ plans: result }));
  } catch (e) {
    next(e);
  }
}

function upgrade(req, res, next) {
  try {
    const { planId } = req.body;
    const plan = db.prepare('SELECT id, name, price, duration, currency FROM subscription_plans WHERE id = ?').get(planId);
    if (!plan) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: 'Plan not found.',
      });
    }
    const expiry = addDurationToDate(new Date(), plan.duration);
    const expiryIsoDate = expiry.toISOString().slice(0, 10);

    db.prepare(
      "UPDATE users SET subscription_plan_id = ?, subscription_expiry = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(planId, expiryIsoDate, req.user.id);

    db.prepare(
      'INSERT INTO payments (user_id, plan_id, amount, currency, status, payment_method, transaction_id) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(req.user.id, planId, plan.price, plan.currency || 'INR', 'completed', 'mock', `txn_${Date.now()}_${req.user.id}`);

    return res.json(successRes({
      plan: plan.name,
      expiry: expiryIsoDate,
    }, 'Subscription upgraded'));
  } catch (e) {
    next(e);
  }
}

function getMySubscription(req, res, next) {
  try {
    const user = db.prepare(
      `SELECT u.subscription_plan_id, u.subscription_expiry,
              p.name AS plan_name, p.slug AS plan_slug, p.price, p.currency, p.duration, p.max_devices, p.max_quality, p.downloads_allowed
       FROM users u
       LEFT JOIN subscription_plans p ON p.id = u.subscription_plan_id
       WHERE u.id = ?`
    ).get(req.user.id);

    const expiry = user && user.subscription_expiry ? new Date(user.subscription_expiry) : null;
    const isExpired = !!(expiry && expiry < new Date());

    return res.json(successRes({
      subscription: {
        planId: user ? user.subscription_plan_id : null,
        planName: user ? (user.plan_name || 'Free') : 'Free',
        planSlug: user ? (user.plan_slug || 'free') : 'free',
        expiry: user ? user.subscription_expiry : null,
        isExpired,
        plan: user
          ? {
              price: user.price ?? 0,
              currency: user.currency || 'INR',
              duration: user.duration || 'monthly',
              maxDevices: user.max_devices ?? 0,
              maxQuality: user.max_quality || 'SD',
              downloadsAllowed: user.downloads_allowed ?? 0,
            }
          : null,
      },
    }));
  } catch (e) {
    next(e);
  }
}

function cancel(req, res, next) {
  try {
    // Cancel = revert to Free immediately (simple model).
    db.prepare(
      "UPDATE users SET subscription_plan_id = ?, subscription_expiry = NULL, updated_at = datetime('now') WHERE id = ?"
    ).run(1, req.user.id);

    return res.json(successRes({
      plan: 'Free',
      expiry: null,
    }, 'Subscription cancelled'));
  } catch (e) {
    next(e);
  }
}

function getPaymentHistory(req, res, next) {
  try {
    const rows = db.prepare(
      `SELECT pay.id, pay.amount, pay.currency, pay.status, pay.payment_method, pay.transaction_id, pay.created_at,
              p.id AS plan_id, p.name AS plan_name, p.slug AS plan_slug, p.duration
       FROM payments pay
       JOIN subscription_plans p ON p.id = pay.plan_id
       WHERE pay.user_id = ?
       ORDER BY pay.created_at DESC
       LIMIT 50`
    ).all(req.user.id);

    return res.json(successRes({ payments: rows }));
  } catch (e) {
    next(e);
  }
}

module.exports = {
  getPlans,
  upgrade,
  getMySubscription,
  cancel,
  getPaymentHistory,
};

import bcrypt from 'bcryptjs';
import { User, RoutineTemplate, RoutineItem } from '../models/index.js';
import { signToken } from '../middleware/auth.js';
import { computeUserTargets } from '../services/calculations.js';

function sanitizeUser(userDoc) {
  const obj = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete obj.password_hash;
  delete obj.__v;
  obj.id = obj._id?.toString();
  return obj;
}

async function seedStarterRoutines(userId) {
  const existing = await RoutineTemplate.countDocuments({ user_id: userId });
  if (existing > 0) return;

  const morning = await RoutineTemplate.create({
    user_id: userId,
    name: 'Morning Glow Routine',
    time_of_day: 'morning',
    category: 'health',
  });
  await RoutineItem.insertMany([
    { user_id: userId, template_id: morning._id, title: 'Drink 500 ml warm water', order: 1 },
    { user_id: userId, template_id: morning._id, title: '10 min sunlight & stretching', order: 2 },
    { user_id: userId, template_id: morning._id, title: 'Review top 3 priorities for today', order: 3 },
  ]);

  const night = await RoutineTemplate.create({
    user_id: userId,
    name: 'Night Wind-Down',
    time_of_day: 'night',
    category: 'personal',
  });
  await RoutineItem.insertMany([
    { user_id: userId, template_id: night._id, title: 'Skincare & herbal tea', order: 1 },
    { user_id: userId, template_id: night._id, title: 'Plan tomorrow’s tasks', order: 2 },
    { user_id: userId, template_id: night._id, title: 'Screens off by 10:45 PM', order: 3 },
  ]);
}

export async function register(req, res, next) {
  try {
    const { name, email, password, ...profileFields } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: normalizedEmail,
      password_hash,
      ...profileFields,
    });

    await seedStarterRoutines(user._id);

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: sanitizeUser(user),
      targets: computeUserTargets(user),
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password_hash');
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: sanitizeUser(user),
      targets: computeUserTargets(user),
    });
  } catch (err) {
    return next(err);
  }
}

export async function logout(req, res) {
  return res.json({ message: 'Logged out successfully' });
}

export async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    return next(err);
  }
}

export async function updateMe(req, res, next) {
  try {
    const updates = { ...req.body };
    delete updates.email;
    delete updates.password_hash;
    delete updates.role;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({
      user: sanitizeUser(user),
      targets: computeUserTargets(user),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMyTargets(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ targets: computeUserTargets(user) });
  } catch (err) {
    return next(err);
  }
}

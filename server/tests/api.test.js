import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { seedReferenceLibraries } from '../services/seedLibrary.js';

let mongoServer;
let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test_secret_key_for_dayly';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
}, 300000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  const collections = await mongoose.connection.db.collections();
  for (const col of collections) {
    await col.deleteMany({});
  }
  await seedReferenceLibraries();
});

async function registerUser(email = 'alice@dayly.app', name = 'Alice') {
  const res = await request(app).post('/api/v1/auth/register').send({
    name,
    email,
    password: 'Password123!',
    gender: 'female',
    height_cm: 165,
    current_weight_kg: 65,
    target_weight_kg: 60,
    goal_direction: 'loss',
    weekly_rate_kg: 0.5,
    activity_level: 'moderate',
  });
  return res;
}

describe('Dayly Phases 3-5 API Integration', () => {
  it('Phase 3: enforces auth, updates profile targets, and persists protein override', async () => {
    const unauth = await request(app).get('/api/v1/me');
    expect(unauth.status).toBe(401);

    const reg = await registerUser();
    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeTruthy();
    expect(reg.body.targets.disclaimer).toContain('not medical advice');

    const token = reg.body.token;
    const initialTdee = reg.body.targets.tdee;

    const updateRes = await request(app)
      .put('/api/v1/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        current_weight_kg: 72,
        activity_level: 'very_active',
        protein_target_override: 155,
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.targets.tdee).toBeGreaterThan(initialTdee);
    expect(updateRes.body.targets.protein.effectiveGrams).toBe(155);
    expect(updateRes.body.targets.protein.isOverride).toBe(true);

    const targetsRes = await request(app)
      .get('/api/v1/me/targets')
      .set('Authorization', `Bearer ${token}`);
    expect(targetsRes.status).toBe(200);
    expect(targetsRes.body.targets.protein.effectiveGrams).toBe(155);
  });

  it('Phase 4: manages recurring tasks, completion %, routines, and habit streaks', async () => {
    const reg = await registerUser();
    const token = reg.body.token;

    // Create recurring daily task + single task
    const t1 = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Morning hydration',
        category: 'health',
        priority: 'high',
        date: '2026-12-10',
        is_recurring: true,
        recurrence_rule: { frequency: 'daily' },
      });
    expect(t1.status).toBe(201);

    const t2 = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Finish project spec',
        category: 'work',
        priority: 'medium',
        date: '2026-12-15',
      });
    expect(t2.status).toBe(201);

    // Complete recurring task on 2026-12-15
    const comp = await request(app)
      .patch(`/api/v1/tasks/${t1.body.task.id}/complete`)
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-12-15', completed: true });
    expect(comp.status).toBe(200);
    expect(comp.body.task.status).toBe('completed');

    const dayTasks = await request(app)
      .get('/api/v1/tasks?date=2026-12-15')
      .set('Authorization', `Bearer ${token}`);
    expect(dayTasks.status).toBe(200);
    expect(dayTasks.body.summary.total).toBe(2);
    expect(dayTasks.body.summary.completed).toBe(1);
    expect(dayTasks.body.summary.completion_pct).toBe(50);

    // Starter routines seeded on registration + apply to date
    const routinesRes = await request(app)
      .get('/api/v1/routines')
      .set('Authorization', `Bearer ${token}`);
    expect(routinesRes.status).toBe(200);
    expect(routinesRes.body.routines.length).toBeGreaterThanOrEqual(2);

    const applyRes = await request(app)
      .post(`/api/v1/routines/${routinesRes.body.routines[0].id}/apply`)
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-12-15' });
    expect(applyRes.status).toBe(201);
    expect(applyRes.body.added_count).toBeGreaterThan(0);

    // Habits & consecutive day streaks
    const habitRes = await request(app)
      .post('/api/v1/habits')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'No added sugar', target_per_day: 1 });
    expect(habitRes.status).toBe(201);
    const habitId = habitRes.body.habit.id;

    await request(app)
      .post(`/api/v1/habits/${habitId}/check`)
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-12-14' });
    const day2Check = await request(app)
      .post(`/api/v1/habits/${habitId}/check`)
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-12-15' });
    expect(day2Check.status).toBe(200);
    expect(day2Check.body.habit.current_streak).toBe(2);
    expect(day2Check.body.habit.best_streak).toBe(2);
  });

  it('Phase 5: logs MET workouts, PPL splits, PR history, and enforces user isolation', async () => {
    const userA = await registerUser('usera@dayly.app', 'User A');
    const userB = await registerUser('userb@dayly.app', 'User B');
    const tokenA = userA.body.token;
    const tokenB = userB.body.token;

    const exRes = await request(app)
      .get('/api/v1/exercises?search=Bench')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(exRes.status).toBe(200);
    expect(exRes.body.exercises.length).toBeGreaterThan(0);
    const benchId = exRes.body.exercises[0].id;

    // Seed PPL split
    const pplRes = await request(app)
      .post('/api/v1/workout-splits/seed-ppl')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(pplRes.status).toBe(201);
    expect(pplRes.body.split.days.length).toBe(3);

    // Log workout with sets
    const workoutRes = await request(app)
      .post('/api/v1/workouts')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        date: '2026-12-15',
        title: 'Push Session',
        type: 'gym',
        duration_min: 60,
        intensity: 'moderate',
        sets: [
          { exercise_id: benchId, set_no: 1, reps: 8, weight_kg: 50 },
          { exercise_id: benchId, set_no: 2, reps: 6, weight_kg: 55 },
        ],
      });
    expect(workoutRes.status).toBe(201);
    // 6.0 MET * 65 kg * 1 hr = 390 kcal
    expect(workoutRes.body.workout.calories_burned).toBe(390);

    const prsRes = await request(app)
      .get('/api/v1/workouts/prs')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(prsRes.status).toBe(200);
    expect(prsRes.body.prs[0].max_weight_kg).toBe(55);

    // Cross-user isolation: User B cannot access/mutate User A's workout
    const workoutId = workoutRes.body.workout.id;
    const forbiddenDelete = await request(app)
      .delete(`/api/v1/workouts/${workoutId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(forbiddenDelete.status).toBe(404);
  });
});

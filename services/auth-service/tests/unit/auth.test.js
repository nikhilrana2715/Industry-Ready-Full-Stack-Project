/**
 * Auth Service – Unit Tests
 *
 * Covers:
 * 1. User model creation and validation
 * 2. Password hashing on save
 * 3. comparePassword method
 * 4. JWT token generation and verification
 */

/* eslint-disable no-undef */
const mongoose = require('mongoose');

// Ensure JWT env vars are set before importing jwt utils
process.env.JWT_SECRET = 'test_jwt_secret_key_for_unit_tests';
process.env.JWT_REFRESH_SECRET = 'test_jwt_refresh_secret_key_for_unit_tests';
process.env.JWT_EXPIRE = '15m';
process.env.JWT_REFRESH_EXPIRE = '7d';
process.env.SERVICE_NAME = 'auth-service';

const User = require('../../src/models/User');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} = require('../../src/utils/jwt');

// --------------- Test Setup ---------------

// Use in-memory MongoDB via mongoMemoryServer or simply mock mongoose.
// For simplicity we test the schema/methods without a running DB where possible.

beforeAll(async () => {
  // Connect to a test database (use MONGO_URI_TEST or fallback)
  const uri = process.env.MONGO_URI_TEST || 'mongodb://localhost:27017/shopverse_auth_test';
  try {
    await mongoose.connect(uri);
  } catch (err) {
    // If MongoDB is not available, skip DB-dependent tests gracefully
    console.warn('MongoDB not available – some tests will be skipped.', err.message);
  }
});

afterAll(async () => {
  // Cleanup: drop the test database and close connection
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.db.dropDatabase();
    await mongoose.connection.close();
  }
});

afterEach(async () => {
  // Clear collections between tests
  if (mongoose.connection.readyState === 1) {
    const collections = mongoose.connection.collections;
    for (const key in collections) {
      await collections[key].deleteMany({});
    }
  }
});

// Helper to skip tests when MongoDB isn't available
const describeWithDB = describe;

// --------------- 1. User Model Creation & Validation ---------------

describeWithDB('User Model – Creation & Validation', () => {
  const validUserData = {
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@example.com',
    password: 'Password123',
  };

  test('should create a user with valid data', async () => {
    const user = await User.create(validUserData);

    expect(user._id).toBeDefined();
    expect(user.firstName).toBe('John');
    expect(user.lastName).toBe('Doe');
    expect(user.email).toBe('john.doe@example.com');
    expect(user.role).toBe('customer');
    expect(user.isActive).toBe(true);
    expect(user.addresses).toEqual([]);
    expect(user.createdAt).toBeDefined();
    expect(user.updatedAt).toBeDefined();
  });

  test('should set default role to customer', async () => {
    const user = await User.create(validUserData);
    expect(user.role).toBe('customer');
  });

  test('should fail when firstName is missing', async () => {
    const data = { ...validUserData };
    delete data.firstName;

    await expect(User.create(data)).rejects.toThrow(/First name is required/);
  });

  test('should fail when lastName is missing', async () => {
    const data = { ...validUserData };
    delete data.lastName;

    await expect(User.create(data)).rejects.toThrow(/Last name is required/);
  });

  test('should fail when email is missing', async () => {
    const data = { ...validUserData };
    delete data.email;

    await expect(User.create(data)).rejects.toThrow(/Email is required/);
  });

  test('should fail when password is missing', async () => {
    const data = { ...validUserData };
    delete data.password;

    await expect(User.create(data)).rejects.toThrow(/Password is required/);
  });

  test('should fail when password is too short', async () => {
    const data = { ...validUserData, password: 'short' };

    await expect(User.create(data)).rejects.toThrow(/at least 8 characters/);
  });

  test('should fail for invalid role', async () => {
    const data = { ...validUserData, role: 'superadmin' };

    await expect(User.create(data)).rejects.toThrow(/customer, seller, or admin/);
  });

  test('should fail for duplicate email', async () => {
    await User.create(validUserData);

    await expect(User.create(validUserData)).rejects.toThrow();
  });

  test('should lowercase the email', async () => {
    const data = { ...validUserData, email: 'UPPER@CASE.COM' };
    const user = await User.create(data);

    expect(user.email).toBe('upper@case.com');
  });

  test('should store addresses array', async () => {
    const data = {
      ...validUserData,
      email: 'addr@test.com',
      addresses: [
        {
          street: '123 Main St',
          city: 'Springfield',
          state: 'IL',
          zipCode: '62701',
          country: 'USA',
        },
      ],
    };

    const user = await User.create(data);
    expect(user.addresses).toHaveLength(1);
    expect(user.addresses[0].city).toBe('Springfield');
  });

  test('toSafeJSON should exclude password and __v', async () => {
    const user = await User.create(validUserData);
    // Manually fetch with password to ensure toSafeJSON strips it
    const fetched = await User.findById(user._id).select('+password');
    const safe = fetched.toSafeJSON();

    expect(safe.password).toBeUndefined();
    expect(safe.__v).toBeUndefined();
    expect(safe.passwordResetToken).toBeUndefined();
    expect(safe.passwordResetExpires).toBeUndefined();
    expect(safe.firstName).toBe('John');
  });

  test('fullName virtual should concatenate first and last name', async () => {
    const user = await User.create(validUserData);
    expect(user.fullName).toBe('John Doe');
  });
});

// --------------- 2. Password Hashing ---------------

describeWithDB('User Model – Password Hashing', () => {
  test('should hash the password before saving', async () => {
    const plainPassword = 'MySecretPass1';
    const user = await User.create({
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.hash@example.com',
      password: plainPassword,
    });

    // Fetch with password
    const fetched = await User.findById(user._id).select('+password');
    expect(fetched.password).not.toBe(plainPassword);
    expect(fetched.password).toMatch(/^\$2[aby]\$/); // bcrypt hash prefix
  });

  test('should NOT re-hash password when other fields are updated', async () => {
    const user = await User.create({
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.nohash@example.com',
      password: 'Password123',
    });

    const fetched = await User.findById(user._id).select('+password');
    const originalHash = fetched.password;

    // Update a non-password field
    fetched.firstName = 'Janet';
    await fetched.save();

    const refetched = await User.findById(user._id).select('+password');
    expect(refetched.password).toBe(originalHash);
  });

  test('should re-hash password when it is changed', async () => {
    const user = await User.create({
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.rehash@example.com',
      password: 'Password123',
    });

    const fetched = await User.findById(user._id).select('+password');
    const originalHash = fetched.password;

    fetched.password = 'NewPassword456';
    await fetched.save();

    const refetched = await User.findById(user._id).select('+password');
    expect(refetched.password).not.toBe(originalHash);
    expect(refetched.password).toMatch(/^\$2[aby]\$/);
  });
});

// --------------- 3. comparePassword Method ---------------

describeWithDB('User Model – comparePassword', () => {
  test('should return true for correct password', async () => {
    const plainPassword = 'CorrectPass1';
    const user = await User.create({
      firstName: 'Test',
      lastName: 'User',
      email: 'compare.correct@example.com',
      password: plainPassword,
    });

    const fetched = await User.findById(user._id).select('+password');
    const result = await fetched.comparePassword(plainPassword);
    expect(result).toBe(true);
  });

  test('should return false for incorrect password', async () => {
    const user = await User.create({
      firstName: 'Test',
      lastName: 'User',
      email: 'compare.wrong@example.com',
      password: 'CorrectPass1',
    });

    const fetched = await User.findById(user._id).select('+password');
    const result = await fetched.comparePassword('WrongPassword');
    expect(result).toBe(false);
  });

  test('should return false for empty string', async () => {
    const user = await User.create({
      firstName: 'Test',
      lastName: 'User',
      email: 'compare.empty@example.com',
      password: 'CorrectPass1',
    });

    const fetched = await User.findById(user._id).select('+password');
    const result = await fetched.comparePassword('');
    expect(result).toBe(false);
  });
});

// --------------- 4. Password Reset Token ---------------

describeWithDB('User Model – createPasswordResetToken', () => {
  test('should generate a reset token and set expiry', async () => {
    const user = await User.create({
      firstName: 'Reset',
      lastName: 'Tester',
      email: 'reset@example.com',
      password: 'Password123',
    });

    const resetToken = user.createPasswordResetToken();

    expect(resetToken).toBeDefined();
    expect(typeof resetToken).toBe('string');
    expect(resetToken.length).toBe(64); // 32 bytes hex = 64 chars
    expect(user.passwordResetToken).toBeDefined();
    expect(user.passwordResetExpires).toBeDefined();
    expect(user.passwordResetExpires.getTime()).toBeGreaterThan(Date.now());
  });
});

// --------------- 5. JWT Token Generation & Verification ---------------

describe('JWT Utilities', () => {
  const mockUser = {
    _id: new mongoose.Types.ObjectId(),
    email: 'jwt@example.com',
    role: 'customer',
  };

  describe('generateAccessToken', () => {
    test('should generate a valid access token string', () => {
      const token = generateAccessToken(mockUser);
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    test('should embed user id, email, and role in payload', () => {
      const token = generateAccessToken(mockUser);
      const decoded = verifyAccessToken(token);

      expect(decoded.id).toBe(mockUser._id.toString());
      expect(decoded.email).toBe(mockUser.email);
      expect(decoded.role).toBe(mockUser.role);
    });

    test('should include exp claim', () => {
      const token = generateAccessToken(mockUser);
      const decoded = verifyAccessToken(token);

      expect(decoded.exp).toBeDefined();
      expect(decoded.iat).toBeDefined();
      expect(decoded.exp).toBeGreaterThan(decoded.iat);
    });
  });

  describe('generateRefreshToken', () => {
    test('should generate a valid refresh token string', () => {
      const token = generateRefreshToken(mockUser);
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });

    test('should embed user id, email, and role in payload', () => {
      const token = generateRefreshToken(mockUser);
      const decoded = verifyRefreshToken(token);

      expect(decoded.id).toBe(mockUser._id.toString());
      expect(decoded.email).toBe(mockUser.email);
      expect(decoded.role).toBe(mockUser.role);
    });
  });

  describe('verifyAccessToken', () => {
    test('should successfully verify a valid access token', () => {
      const token = generateAccessToken(mockUser);
      const decoded = verifyAccessToken(token);

      expect(decoded).toBeDefined();
      expect(decoded.id).toBe(mockUser._id.toString());
    });

    test('should throw for an invalid token', () => {
      expect(() => verifyAccessToken('invalid.token.here')).toThrow();
    });

    test('should throw for a token signed with wrong secret', () => {
      const jwt = require('jsonwebtoken');
      const badToken = jwt.sign({ id: 'test' }, 'wrong_secret', { expiresIn: '15m' });

      expect(() => verifyAccessToken(badToken)).toThrow();
    });
  });

  describe('verifyRefreshToken', () => {
    test('should successfully verify a valid refresh token', () => {
      const token = generateRefreshToken(mockUser);
      const decoded = verifyRefreshToken(token);

      expect(decoded).toBeDefined();
      expect(decoded.id).toBe(mockUser._id.toString());
    });

    test('should throw for an invalid refresh token', () => {
      expect(() => verifyRefreshToken('invalid.refresh.token')).toThrow();
    });

    test('should reject an access token used as refresh token (different secret)', () => {
      const accessToken = generateAccessToken(mockUser);
      // access token is signed with JWT_SECRET, not JWT_REFRESH_SECRET
      expect(() => verifyRefreshToken(accessToken)).toThrow();
    });
  });

  describe('Token Separation', () => {
    test('access and refresh tokens should be different strings', () => {
      const access = generateAccessToken(mockUser);
      const refresh = generateRefreshToken(mockUser);

      expect(access).not.toBe(refresh);
    });
  });
});

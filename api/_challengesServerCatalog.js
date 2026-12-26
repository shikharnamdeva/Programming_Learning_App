/**
 * SERVER-ONLY Challenge Test Case Registry (Public + Hidden Test Cases)
 * Covers all 22 C Coding Challenges across Beginner, Intermediate, and Advanced C.
 * Hidden test cases MUST NEVER be sent to the frontend before or after submission.
 */

export const SERVER_CHALLENGE_SUITES = Object.freeze({
  c_challenge_01: [
    { id: 'pub_1', hidden: false, input: '', expectedOutput: 'Hello, CODEQUEST!' },
    { id: 'hid_1', hidden: true, input: 'ignored_stdin', expectedOutput: 'Hello, CODEQUEST!' },
  ],
  c_challenge_02: [
    { id: 'pub_1', hidden: false, input: '', expectedOutput: 'Learn to Code.\nLevel Up!' },
  ],
  c_challenge_03: [
    { id: 'pub_1', hidden: false, input: '15 42', expectedOutput: '42 15' },
    { id: 'pub_2', hidden: false, input: '-7 99', expectedOutput: '99 -7' },
    { id: 'hid_1', hidden: true, input: '0 0', expectedOutput: '0 0' },
    { id: 'hid_2', hidden: true, input: '100000 -100000', expectedOutput: '-100000 100000' },
  ],
  c_challenge_04: [
    { id: 'pub_1', hidden: false, input: 'A', expectedOutput: '65' },
    { id: 'pub_2', hidden: false, input: 'z', expectedOutput: '122' },
    { id: 'hid_1', hidden: true, input: '0', expectedOutput: '48' },
  ],
  c_challenge_05: [
    { id: 'pub_1', hidden: false, input: '37.0', expectedOutput: '98.60' },
    { id: 'pub_2', hidden: false, input: '0', expectedOutput: '32.00' },
    { id: 'hid_1', hidden: true, input: '-40', expectedOutput: '-40.00' },
    { id: 'hid_2', hidden: true, input: '100', expectedOutput: '212.00' },
  ],
  c_challenge_06: [
    { id: 'pub_1', hidden: false, input: '29 6', expectedOutput: '4 5' },
    { id: 'pub_2', hidden: false, input: '100 25', expectedOutput: '4 0' },
    { id: 'hid_1', hidden: true, input: '7 9', expectedOutput: '0 7' },
  ],
  c_challenge_07: [
    { id: 'pub_1', hidden: false, input: '85', expectedOutput: 'UNLOCKED' },
    { id: 'pub_2', hidden: false, input: '79', expectedOutput: 'RETRY' },
    { id: 'hid_1', hidden: true, input: '80', expectedOutput: 'UNLOCKED' },
    { id: 'hid_2', hidden: true, input: '0', expectedOutput: 'RETRY' },
  ],
  c_challenge_08: [
    { id: 'pub_1', hidden: false, input: '2000', expectedOutput: 'LEAP' },
    { id: 'pub_2', hidden: false, input: '1900', expectedOutput: 'COMMON' },
    { id: 'pub_3', hidden: false, input: '2028', expectedOutput: 'LEAP' },
    { id: 'hid_1', hidden: true, input: '2100', expectedOutput: 'COMMON' },
    { id: 'hid_2', hidden: true, input: '2400', expectedOutput: 'LEAP' },
  ],
  c_challenge_09: [
    { id: 'pub_1', hidden: false, input: '12 * 4', expectedOutput: '48' },
    { id: 'pub_2', hidden: false, input: '15 / 0', expectedOutput: 'ERR' },
    { id: 'hid_1', hidden: true, input: '20 - 27', expectedOutput: '-7' },
    { id: 'hid_2', hidden: true, input: '19 / 5', expectedOutput: '3' },
  ],
  c_challenge_10: [
    { id: 'pub_1', hidden: false, input: '9 10', expectedOutput: 'A 90.0' },
    { id: 'pub_2', hidden: false, input: '10 10', expectedOutput: 'S 100.0' },
    { id: 'pub_3', hidden: false, input: '7 10', expectedOutput: 'F 70.0' },
    { id: 'hid_1', hidden: true, input: '17 20', expectedOutput: 'B 85.0' },
    { id: 'hid_2', hidden: true, input: '16 20', expectedOutput: 'B 80.0' },
  ],
  c_challenge_11: [
    { id: 'pub_1', hidden: false, input: '5', expectedOutput: '120' },
    { id: 'pub_2', hidden: false, input: '0', expectedOutput: '1' },
    { id: 'hid_1', hidden: true, input: '12', expectedOutput: '479001600' },
  ],
  c_challenge_12: [
    { id: 'pub_1', hidden: false, input: '3', expectedOutput: '*\n**\n***' },
    { id: 'hid_1', hidden: true, input: '1', expectedOutput: '*' },
    { id: 'hid_2', hidden: true, input: '4', expectedOutput: '*\n**\n***\n****' },
  ],
  c_challenge_13: [
    { id: 'pub_1', hidden: false, input: '29', expectedOutput: 'PRIME' },
    { id: 'pub_2', hidden: false, input: '1', expectedOutput: 'NOT_PRIME' },
    { id: 'hid_1', hidden: true, input: '2', expectedOutput: 'PRIME' },
    { id: 'hid_2', hidden: true, input: '49', expectedOutput: 'NOT_PRIME' },
  ],
  c_challenge_14: [
    { id: 'pub_1', hidden: false, input: '4\n3 9 -2 7', expectedOutput: '9 17' },
    { id: 'hid_1', hidden: true, input: '3\n-10 -5 -20', expectedOutput: '-5 -35' },
  ],
  c_challenge_15: [
    { id: 'pub_1', hidden: false, input: '48 18', expectedOutput: '6' },
    { id: 'pub_2', hidden: false, input: '17 13', expectedOutput: '1' },
    { id: 'hid_1', hidden: true, input: '1000000000000 250000000000', expectedOutput: '250000000000' },
  ],
  c_challenge_16: [
    { id: 'pub_1', hidden: false, input: '4\n10 20 30 40', expectedOutput: '40 30 20 10' },
    { id: 'hid_1', hidden: true, input: '1\n99', expectedOutput: '99' },
    { id: 'hid_2', hidden: true, input: '5\n1 2 3 4 5', expectedOutput: '5 4 3 2 1' },
  ],
  c_challenge_17: [
    { id: 'pub_1', hidden: false, input: 'level', expectedOutput: 'PALINDROME' },
    { id: 'pub_2', hidden: false, input: 'quest', expectedOutput: 'NO' },
    { id: 'hid_1', hidden: true, input: 'a', expectedOutput: 'PALINDROME' },
    { id: 'hid_2', hidden: true, input: 'abba', expectedOutput: 'PALINDROME' },
  ],
  c_challenge_18: [
    { id: 'pub_1', hidden: false, input: '3\n1000000000 2000000000 3000000000', expectedOutput: '6000000000' },
    { id: 'hid_1', hidden: true, input: '2\n-50 125', expectedOutput: '75' },
  ],
  c_challenge_19: [
    { id: 'pub_1', hidden: false, input: '16', expectedOutput: '1 POW2' },
    { id: 'pub_2', hidden: false, input: '13', expectedOutput: '3 NO' },
    { id: 'hid_1', hidden: true, input: '0', expectedOutput: '0 NO' },
    { id: 'hid_2', hidden: true, input: '1024', expectedOutput: '1 POW2' },
  ],
  c_challenge_20: [
    { id: 'pub_1', hidden: false, input: '{[()]}', expectedOutput: 'VALID' },
    { id: 'pub_2', hidden: false, input: '{[(])}', expectedOutput: 'INVALID' },
    { id: 'hid_1', hidden: true, input: '(((', expectedOutput: 'INVALID' },
    { id: 'hid_2', hidden: true, input: '()[]{}', expectedOutput: 'VALID' },
  ],
  c_challenge_21: [
    { id: 'pub_1', hidden: false, input: '5 19\n40 7 19 2 88', expectedOutput: '2' },
    { id: 'pub_2', hidden: false, input: '4 50\n1 3 5 7', expectedOutput: '-1' },
    { id: 'hid_1', hidden: true, input: '3 -5\n10 -5 0', expectedOutput: '0' },
  ],
  c_challenge_22: [
    {
      id: 'pub_1',
      hidden: false,
      input: '5\nSET xp 120\nSET bonus 30\nGET xp\nSUM\nGET unknown',
      expectedOutput: '120\n150\nMISSING',
    },
    {
      id: 'hid_1',
      hidden: true,
      input: '4\nSET a 10\nSET a 25\nGET a\nSUM',
      expectedOutput: '25\n25',
    },
  ],
});

const { randomUUID } = require('node:crypto');

const users = [];

const findByEmail = email => users.find(user => user.email === email);

const createUser = ({ email, passwordHash }) => {
  if (findByEmail(email)) {
    return null;
  }

  const user = {
    id: randomUUID(),
    email,
    passwordHash
  };

  users.push(user);
  return user;
};

module.exports = {
  findByEmail,
  createUser
};

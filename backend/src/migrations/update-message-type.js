const { Sequelize } = require('sequelize');
const dotenv = require('dotenv');

dotenv.config();

// Create a connection to the database
const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    dialectOptions: {
      host: process.env.DB_HOST === 'localhost' ? '127.0.0.1' : process.env.DB_HOST
    }
  }
);

async function updateMessageTypeEnum() {
  try {
    console.log('Starting database migration...');
    
    // Connect to the database
    await sequelize.authenticate();
    console.log('Connected to database successfully.');
    
    // Alter the type column to add new ENUM values
    const query = `
      ALTER TABLE Messages 
      MODIFY COLUMN \`type\` ENUM(
        'text', 'image', 'video', 'audio', 'pdf', 'file', 'gif', 'sticker',
        'call-started', 'call-accepted', 'call-rejected', 'call-missed', 'call-ended'
      ) NOT NULL DEFAULT 'text';
    `;
    
    console.log('Executing migration query...');
    await sequelize.query(query);
    
    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    // Close the connection
    await sequelize.close();
  }
}

// Run the migration
updateMessageTypeEnum();

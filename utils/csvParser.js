const fs = require('fs');
const { parse } = require('csv-parse/sync');

/**
 * Parse CSV file and extract people data
 * Expected CSV format:
 * name,email
 * Alice Johnson,alice@example.com
 * Bob Smith,bob@example.com
 */
const parseCSV = (filePath) => {
  return new Promise((resolve, reject) => {
    try {
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      
      const records = parse(fileContent, {
        columns: true, // Use first row as column headers
        skip_empty_lines: true,
        trim: true
      });

      // Validate and format the data
      const people = [];
      const errors = [];

      records.forEach((record, index) => {
        const lineNum = index + 2; // +2 because of header and 0-based index
        
        if (!record.name || !record.email) {
          errors.push(`Line ${lineNum}: Missing name or email`);
          return;
        }

        // Basic email validation
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)) {
          errors.push(`Line ${lineNum}: Invalid email format: ${record.email}`);
          return;
        }

        people.push({
          name: record.name.trim(),
          email: record.email.trim()
        });
      });

      if (errors.length > 0) {
        reject(new Error(`CSV validation errors:\n${errors.join('\n')}`));
      } else if (people.length === 0) {
        reject(new Error('No valid people found in CSV'));
      } else {
        resolve(people);
      }
    } catch (error) {
      reject(new Error(`Failed to parse CSV: ${error.message}`));
    }
  });
};

module.exports = {
  parseCSV
};


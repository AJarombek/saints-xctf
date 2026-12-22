/**
 * Inline the CSS of an email into its HTML, since most email clients ignore stylesheets.  Used by build.sh.
 * Usage: node inline-css.js <email directory> <output file>
 * @author Andrew Jarombek
 * @since 12/22/2026
 */

const fs = require('node:fs');
const path = require('node:path');

const [, , directory, output] = process.argv;

(async () => {
    const { default: juice } = await import('juice');
    const read = (file) => fs.readFileSync(path.join(directory, file), 'utf8');

    fs.writeFileSync(output, juice.inlineContent(read('email.html'), read('email.css')));
})();

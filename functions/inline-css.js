/**
 * Inline the CSS of an email into its HTML, since most email clients ignore stylesheets.  Used by build.sh.
 * Usage: node inline-css.js <email directory> <output file>
 * @author Andrew Jarombek
 * @since 12/22/2026
 */

const fs = require('node:fs');
const path = require('node:path');
const cssInline = require('@css-inline/css-inline-wasm');

const [, , directory, output] = process.argv;

(async () => {
    await cssInline.initWasm(fs.readFileSync(require.resolve('@css-inline/css-inline-wasm/index_bg.wasm')));

    // cssToAttributes adds the width, height and align attributes that older email clients read instead of CSS.
    const html = cssInline.inline(fs.readFileSync(path.join(directory, 'email.html'), 'utf8'), {
        extraCss: fs.readFileSync(path.join(__dirname, 'email.css'), 'utf8'),
        styleTags: 'keep',
        linkTags: 'keep',
        cssToAttributes: true
    });
    fs.writeFileSync(output, html);
})();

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
    const read = (file) => fs.readFileSync(path.join(directory, file), 'utf8');

    // cssToAttributes adds the width, height and align attributes that older email clients read instead of CSS.
    const html = cssInline.inline(read('email.html'), {
        extraCss: read('email.css'),
        styleTags: 'keep',
        linkTags: 'keep',
        cssToAttributes: true
    });
    fs.writeFileSync(output, html);
})();

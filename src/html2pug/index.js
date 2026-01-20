import { parseHTML } from 'linkedom'
import { Pugifier } from './pugifier.js'

const defaultOptions = {
  // html2pug options
  fragment: false,
  tabs: false,
  spaces: 4,
  commas: true,
  doubleQuotes: false,

  // html-minifier options
  caseSensitive: true,
  removeEmptyAttributes: true,
  collapseWhitespace: true,
  collapseBooleanAttributes: true,
  preserveLineBreaks: true,
}

export default function html2pug(sourceHtml, options = {}) {
    const opts = { ...defaultOptions, ...options }
    // Minify source HTML
//   const html = minify(sourceHtml, opts)
    //Skip minification
    const html = sourceHtml

    const { fragment, tabs, spaces, commas, doubleQuotes } = opts
    const pugifierOptions = { tabs, spaces, commas, doubleQuotes }

    // Parse HTML and convert to Pug
    let doc
    if (fragment) {
        // For fragments, parse as full document and extract body children
        // linkedom requires full document structure to populate body.childNodes
        const { document } = parseHTML(`<!doctype html><html><body>${html}</body></html>`)
        doc = document.body
    } else {
        const { document } = parseHTML(html)
        doc = document
    }
    const pugifier = new Pugifier(doc, pugifierOptions)
    return pugifier.process()
}
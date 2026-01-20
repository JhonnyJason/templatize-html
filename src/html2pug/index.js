
import { parse, parseFragment } from 'parse5' // nodejs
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
    const doc = fragment ? parseFragment(html) : parse(html)
    const pugifier = new Pugifier(doc, pugifierOptions)
    return pugifier.process()
}
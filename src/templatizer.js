/*###########################################################
# Templatizer

Extracts content from HTML and generates:
- Pug templates with mustache placeholders
- Content mappings (selector → pugKey → content)
- Separate files for dynamic sections

NOT a module - no initialize function.
###########################################################*/

import { parseHTML } from 'linkedom'
import html2pug from './html2pug/index.js'

//###########################################################
// Constants
const TEXT_ATTRIBUTES = ["aria-label", "placeholder"]
const HTML_TAG = "html(lang=languageTag)\n"
const BODY_SECTION = "\n\n        include {{{stylesInclude}}}\n    body\n        include {{{bodyInclude}}}\n        include {{{scriptsInclude}}}"

//###########################################################
// State container for a single templatization run
function createState() {
    return {
        doc: null,
        idBase: "unuID",
        idCount: 0,
        keyBase: "unuKey",
        keyCount: 0,
        mustacheKeyBase: "unuMKey",
        mustacheKeyCount: 0,
        content: {},
        metaMap: {},
        attributeReplacements: [],
        dynamicFiles: {} // id → content for dynamic section files
    }
}

//###########################################################
/**
 * Main entry point - templatize HTML content
 * @param {string} htmlOnly - HTML string (style/script already extracted)
 * @returns {object} Result with all generated artifacts
 */
export function templatize(htmlOnly) {
    const state = createState()

    // Parse HTML
    const { document } = parseHTML(htmlOnly)
    state.doc = document

    // Ensure our ID base is unique
    ensureUnusedIdBase(state)

    // Setup default includes in content
    // We expect pagename to be available in globalThis :-)
    state.content.stylesInclude = "styles-include.pug"
    state.content.bodyInclude = `../../source/${pagename}/${pagename}body.pug`
    state.content.scriptsInclude = "scripts-include.pug"

    const head = document.head
    const body = document.body

    // Process head
    processNode(head, state.content, "", state)
    let pugHeadMustache = toPug(head.outerHTML)
    pugHeadMustache = processAttributeReplacements(pugHeadMustache, state)
    const documentHead = prepareDocumentHead(pugHeadMustache)

    // Process body
    processNode(body, state.content, "", state)
    cleanOutIndexKeys(state.content, state.metaMap)
    writeDynamicTemplatesToBody(body, state)

    // Generate body pug
    let pugBodyMustache = toPugFragment(body.innerHTML)
    pugBodyMustache = processAttributeReplacements(pugBodyMustache, state)

    return {
        documentHead,           // document-head.mustache content
        body: pugBodyMustache,  // body.mustache content
        staticContent: state.content,  // full-content.json
        meta: state.metaMap,    // meta.json
        dynamicContent: state.dynamicFiles // { "unuID0": {...}, "list-item:unuID1": {...} }
    }
}

//###########################################################
// HTML to Pug conversion helpers

function toPugFragment(html) {
    let result = html2pug(html, { fragment: true })
    result = result.replaceAll('\t', '    ')
    result = result.replaceAll('\nctemplate#', '\ntemplate#')
    return result
}

function toPug(html) {
    let result = html2pug(html)
    result = result.replaceAll('\t', '    ')
    result = result.replaceAll('\nctemplate#', '\ntemplate#')
    return result
}

//###########################################################
function prepareDocumentHead(pugString) {
    pugString = pugString.replace('html\n', HTML_TAG)
    pugString = pugString.replace('\n    body', BODY_SECTION)
    pugString = 'doctype html\n' + pugString
    return pugString
}

function processAttributeReplacements(str, state) {
    for (const replacor of state.attributeReplacements) {
        str = str.replaceAll(replacor.pattern, replacor.newContent)
    }
    return str
}

//###########################################################
// Main recursive processing

function processNode(el, content, selector, state) {
    processAttributes(el, content, selector, state)
    if (isEmptyLeaf(el) || hasNoText(el)) return

    if (typeof el.getAttribute("dynamic") === "string") {
        return processDynamic(el, content, selector, state)
    } else if (typeof el.getAttribute("dynamic-list") === "string") {
        return processDynamicList(el, content, selector, state)
    } else {
        return processStatic(el, content, selector, state)
    }
}

//###########################################################
function processStatic(el, content, selector, state) {
    selector = newSelector(el, selector)
    selector = addIndexInfo(selector, content, state.metaMap)

    const nodes = el.childNodes
    let hasText = false
    const relevantNodes = []

    for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i]

        switch (node.nodeType) {
            case 1: // Element node
                if (!isEmptyLeaf(el) && !hasNoText(el)) {
                    relevantNodes.push(node)
                }
                break
            case 3: // Text node
                const realText = node.textContent.replace(/\s/g, "")
                if (realText) hasText = true
                break
            case 8: // Comment node - ignore
                break
        }
    }

    if (hasText) {
        const pugKey = getUnusedKey(state)
        const mustacheKey = getUnusedMustacheKey(state)
        const params = {
            selector,
            mustacheKey,
            pugString: "!{templated." + pugKey + "}",
            pugKey,
            content: el.innerHTML
        }
        addToContent(content, params, state.metaMap)
        el.textContent = "{{{" + mustacheKey + "}}}"
        return
    }

    for (const node of relevantNodes) {
        processNode(node, content, selector, state)
    }
}

//###########################################################
function processDynamic(el, content, selector, state) {
    selector = newSelector(el, selector)

    const subContent = {}
    const id = getUnusedID(state)
    subContent.id = id

    el.removeAttribute("dynamic")
    el.setAttribute("dynamic-id", id)

    processNode(el, subContent, "#" + id, state)

    const template = el.innerHTML
    el.innerHTML = ""

    if (!content.dynamic) content.dynamic = {}
    content.dynamic[id] = template

    // Move meta entries to subContent and store as dynamic file
    const dynamicMeta = {}
    for (const key of Object.keys(subContent)) {
        if (key === "id") continue
        const meta = state.metaMap[key]
        if (meta) {
            delete state.metaMap[key]
            dynamicMeta[key] = meta
        }
    }

    state.dynamicFiles[id] = dynamicMeta
}

//###########################################################
function processDynamicList(el, content, selector, state) {
    selector = newSelector(el, selector)

    const subContent = {}
    const id = getUnusedID(state)
    subContent.id = id

    const childEl = el.firstElementChild
    el.innerHTML = ""

    el.removeAttribute("dynamic-list")
    el.setAttribute("dynamic-id", id)

    processNode(childEl, subContent, "#" + id, state)

    childEl.setAttribute("dynamic-data-index", "{{{index}}}")
    const template = childEl.outerHTML

    if (!content.dynamicList) content.dynamicList = {}
    content.dynamicList[id] = template

    // Move meta entries to subContent and store as dynamic file
    const dynamicMeta = {}
    for (const key of Object.keys(subContent)) {
        if (key === "id") continue
        const meta = state.metaMap[key]
        if (meta) {
            delete state.metaMap[key]
            dynamicMeta[key] = meta
        }
    }

    state.dynamicFiles["list-item:" + id] = dynamicMeta
}

//###########################################################
function processAttributes(el, content, selector, state) {
    selector = newSelector(el, selector)

    for (const attrName of TEXT_ATTRIBUTES) {
        const attr = el.getAttribute(attrName)
        if (attr) {
            const attrSelector = selector + "[" + attrName + "]"
            const pugKey = getUnusedKey(state)
            const mustacheKey = getUnusedMustacheKey(state)
            const params = {
                selector: attrSelector,
                mustacheKey,
                pugKey,
                pugString: "templated." + pugKey,
                content: attr
            }
            addToContent(content, params, state.metaMap)

            state.attributeReplacements.push({
                pattern: attrName + "='" + attr + "'",
                newContent: attrName + "={{{" + mustacheKey + "}}}"
            })
        }
    }
}

//###########################################################
// Selector building

function newSelector(el, selector) {
    const id = el.id
    if (id) return "#" + id

    const cls = el.className
    if (cls && typeof cls === 'string') {
        selector += " > ." + cls.split(" ").join(".")
    } else {
        selector += " > " + el.tagName.toLowerCase()
    }

    return selector
}

function addIndexInfo(selector, content, metaMap) {
    if (typeof content[selector] === "string") {
        const oldContent = content[selector]
        content[selector] = 2
        const newSelectorOld = selector + ":nth-child(1)"
        content[newSelectorOld] = oldContent

        // Update meta mapping
        const oldMeta = metaMap[selector]
        if (oldMeta) {
            metaMap[newSelectorOld] = oldMeta
        }

        return selector + ":nth-child(2)"
    }

    if (typeof content[selector] === "number") {
        const num = ++content[selector]
        return selector + ":nth-child(" + num + ")"
    }

    return selector
}

//###########################################################
// Content management

function addToContent(cObj, params, metaMap) {
    if (params.pugString) {
        cObj[params.selector] = params.pugString
    } else {
        cObj[params.selector] = params.content
    }
    metaMap[params.selector] = {
        mustacheKey: params.mustacheKey,
        pugKey: params.pugKey,
        pugString: params.pugString,
        content: params.content
    }
}

function cleanOutIndexKeys(content, metaMap) {
    const keys = Object.keys(content)
    for (const key of keys) {
        if (typeof content[key] === "string") continue
        if (typeof content[key] === "number") {
            cleanOut(content, key, metaMap)
        }
        if (typeof content[key] === "object") {
            cleanOutIndexKeys(content[key], metaMap)
        }
    }
}

function cleanOut(content, key, metaMap) {
    const oldMeta = metaMap[key]
    const newKey = key + ":nth-child(1)"
    if (oldMeta) {
        metaMap[newKey] = oldMeta
    }

    delete metaMap[key]
    delete content[key]
}

//###########################################################
// Dynamic template injection

function writeDynamicTemplatesToBody(body, state) {
    const dynamic = state.content.dynamic
    delete state.content.dynamic

    const dynamicList = state.content.dynamicList
    delete state.content.dynamicList

    if (dynamic) {
        for (const key of Object.keys(dynamic)) {
            const templateEl = state.doc.createElement("ctemplate")
            templateEl.innerHTML = dynamic[key]
            templateEl.id = key
            body.append(templateEl)
        }
    }

    if (dynamicList) {
        for (const key of Object.keys(dynamicList)) {
            const templateEl = state.doc.createElement("ctemplate")
            templateEl.innerHTML = dynamicList[key]
            templateEl.id = key
            body.append(templateEl)
        }
    }
}

//###########################################################
// Utility functions

function getUnusedID(state) {
    return state.idBase + state.idCount++
}

function getUnusedKey(state) {
    return state.keyBase + state.keyCount++
}

function getUnusedMustacheKey(state) {
    return state.mustacheKeyBase + state.mustacheKeyCount++
}

function ensureUnusedIdBase(state) {
    while (state.doc.getElementById(state.idBase + '0')) {
        state.idBase += 'x'
    }
}

function hasNoText(el) {
    let text = el.innerText
    if (text) {
        text = text.replace(/\s/g, "")
        if (text) return false
    }
    return true
}

function isEmptyLeaf(el) {
    let html = el.innerHTML
    if (html) {
        html = html.replace(/\s/g, "")
        if (html) return false
    }
    return true
}

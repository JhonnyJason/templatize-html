/*###########################################################
# File Utilities

Handles file I/O with hash-based change detection.
Manages metaData.json for tracking file hashes.

Requires pth.pathSetup() to be called first.
Requires pagename to be available in globalThis.

metaData.json structure:
{
  "cli": "templatize-html@0.1.0",
  "pages": {
    "<pagename>": {
      "inputFile": { "path": "..." },
      "style": { "path": "..." },
      "script": { "path": "..." },
      ...
    }
  },
  "hashes": {
    "<filepath>": "<hash>",
    ...
  }
}


Exported API:
- readInputFile() - reads HTML input file
- writeScript(content) - writes script if changed, returns boolean
- writeStyle(content) - writes style if changed, returns boolean
- writeHeadMustache(content) - writes document-head.mustache
- writeBodyMustache(content) - writes body.mustache
- writeStaticContent(content) - writes static content JSON
- writeMappingsFile(fileName, content) - writes to mappings dir
- writeDynamicContentFile(fileName, content) - writes to dynamic content dir

###########################################################*/

//###########################################################
import fs from "node:fs"
import nodePath from "node:path"
import crypto from "node:crypto"

//###########################################################
import * as pth from "./pathmodule.js"
import * as cfg from "../config.js"

//###########################################################
//#region Internal State
let metaData = null

//#endregion

//###########################################################
//#region Internal Functions

const getCliString = () => `${cfg.appName}@${cfg.appVersion}`

const createEmptyMetaData = () => ({
    cli: getCliString(),
    hashes: {}
})

const ensureDirectoryExists = (filePath) => {
    const dir = nodePath.dirname(filePath)
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
    }
}

const computeHash = (content) => {
    return crypto.createHash("sha256").update(content, "utf8").digest("hex")
}

const ensureMetaDataLoaded = () => {
    if (metaData !== null) return

    const metaDataPath = pth.getMetaDataPath()

    if (fs.existsSync(metaDataPath)) {
        const content = fs.readFileSync(metaDataPath, { encoding: "utf8" })
        metaData = JSON.parse(content)
        metaData.cli = getCliString()
    } else {
        metaData = createEmptyMetaData()
    }
}

const saveMetaData = () => {
    const metaDataPath = pth.getMetaDataPath()
    ensureDirectoryExists(metaDataPath)
    const content = JSON.stringify(metaData, null, 2)
    fs.writeFileSync(metaDataPath, content, { encoding: "utf8" })
}

const writeFileIfChanged = (filePath, content) => {
    ensureMetaDataLoaded()

    const newHash = computeHash(content)
    const existingHash = metaData.hashes[filePath]

    if (existingHash === newHash) {
        return false
    }

    ensureDirectoryExists(filePath)
    fs.writeFileSync(filePath, content, { encoding: "utf8" })

    metaData.hashes[filePath] = newHash
    saveMetaData()

    return true
}

//#endregion

//###########################################################
//#region Exported Functions

/**
 * Read the HTML input file
 * @returns {string} file content
 */
export const readInputFile = () => {
    const filePath = pth.getInputFilePath()
    return fs.readFileSync(filePath, { encoding: "utf8" })
}

/**
 * Write script content if changed
 * @param {string} content
 * @returns {boolean} true if written, false if unchanged
 */
export const writeScript = (content) => {
    return writeFileIfChanged(pth.getScriptPath(), content)
}

/**
 * Write style content if changed
 * @param {string} content
 * @returns {boolean} true if written, false if unchanged
 */
export const writeStyle = (content) => {
    return writeFileIfChanged(pth.getStylePath(), content)
}

/**
 * Write document head mustache template if changed
 * @param {string} content
 * @returns {boolean} true if written, false if unchanged
 */
export const writeHeadMustache = (content) => {
    return writeFileIfChanged(pth.getDocumentHeadMustachePath(), content)
}

/**
 * Write body mustache template if changed
 * @param {string} content
 * @returns {boolean} true if written, false if unchanged
 */
export const writeBodyMustache = (content) => {
    return writeFileIfChanged(pth.getBodyMustachePath(), content)
}

/**
 * Write static content JSON if changed
 * @param {object} content
 * @returns {boolean} true if written, false if unchanged
 */
export const writeStaticContent = (content) => {
    const json = JSON.stringify(content, null, 4)
    return writeFileIfChanged(pth.getStaticContentPath(), json)
}

/**
 * Write a mappings file (e.g., meta.json) if changed
 * @param {string} fileName
 * @param {object} content
 * @returns {boolean} true if written, false if unchanged
 */
export const writeMappingsFile = (fileName, content) => {
    const json = JSON.stringify(content, null, 4)
    return writeFileIfChanged(pth.getMappingsPath(fileName), json)
}

/**
 * Write a dynamic content file if changed
 * @param {string} fileName
 * @param {object} content
 * @returns {boolean} true if written, false if unchanged
 */
export const writeDynamicContentFile = (fileName, content) => {
    const json = JSON.stringify(content, null, 4)
    return writeFileIfChanged(pth.getDynamicContentPath(fileName), json)
}

//#endregion

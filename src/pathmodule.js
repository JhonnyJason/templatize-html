/*###########################################################
# Path Management

This module is the central which knows about all paths.
It resolves all paths to absolute ones.
It provides the correct paths to the rest of the CLI. 

Variables like *Path - means path to file.
Variables like *Dir - means path to directory.

###########################################################*/

//###########################################################
import fs from "node:fs"
import path from "node:path"
import M from "mustache"

//###########################################################
//#region Local Variables
let defaultOutputMap = null
let outputMap = null

//###########################################################
let inputFilePath = ""

//###########################################################
//#region All paths defined in outputMap
let metaDataPath = ""

let scriptPath = ""
let stylePath = ""
let documentHeadMustachePath = ""
let bodyMustachePath = ""
let documentHeadPugPath = ""
let bodyPugPath = ""
let staticContentPath = ""

let dynamicContentDir = ""
let contentMappingsDir = ""

// For convenience we take the internal variable names here as the valid keys
const validOutputMapKeys = [
    "metaDataPath",
    "scriptPath",
    "stylePath",
    "documentHeadMustachePath",
    "bodyMustachePath",
    "documentHeadPugPath",
    "bodyPugPath",
    "staticContentPath",
    "dynamicContentDir",
    "contentMappingsDir"
]
//#endregion

//###########################################################
const htmlEnding  = ".html"

//#endregion


//###########################################################
export const initialize = async (cfg) => {
    defaultOutputMap = cfg.outputMap
    
    // temporary throw function for compact throwing
    const throwErr = (key) => {
        throw new Error(`In the default outputMap the key "${key}" is invalid or missing!\nThis needs to be fixed in the configmodule!`)
    }
    
    // check the defaultMap in the config file for validity
    validOutputMapKeys.forEach((key) => {
        if( typeof defaultOutputMap[key] !== "string" ){ throwErr(key) }
    })
}


//###########################################################
//#region Local Functions
const derivePagename = (inputPath) => {
    // TODO check if this is a reasonable implementation :-)
    return path.basename(inputPath, htmlEnding)
}

const resolveOutputPaths = (outputMap, wd) => {
    // render Template with pagename and resolve path
    let tmp = M.render(outputMap["metaDataPath"], {pagename})
    metaDataPath = path.resolve(wd, tmp)

    tmp = M.render(outputMap["scriptPath"], {pagename})
    scriptPath = path.resolve(wd, tmp)
    tmp = M.render(outputMap["stylePath"], {pagename})
    stylePath = path.resolve(wd, tmp)

    tmp = M.render(outputMap["documentHeadMustachePath"], {pagename})
    documentHeadMustachePath = path.resolve(wd, tmp)
    tmp = M.render(outputMap["documentHeadPugPath"], {pagename})
    documentHeadPugPath = path.resolve(wd, tmp)
    
    tmp = M.render(outputMap["bodyMustachePath"], {pagename})
    bodyMustachePath = path.resolve(wd, tmp)
    tmp = M.render(outputMap["bodyPugPath"], {pagename})
    bodyPugPath = path.resolve(wd, tmp)
    
    tmp = M.render(outputMap["staticContentPath"], {pagename})
    staticContentPath = path.resolve(wd, tmp)

    tmp = M.render(outputMap["dynamicContentDir"], {pagename})
    dynamicContentDir = path.resolve(wd, tmp)
    tmp = M.render(outputMap["contentMappingsDir"], {pagename})
    contentMappingsDir = path.resolve(wd, tmp)
    
    return
}

//#endregion

//###########################################################
//#region Exported Functions
//###########################################################
export const pathSetup = (targetFilePath, outputMapPath) => {
    let wd  = process.cwd()
    inputFilePath = path.resolve(wd, targetFilePath) // Is this robust?
    globalThis.pagename = derivePagename(inputFilePath)


    if(typeof outputMapPath === "string" && outputMapPath.length > 0) {
        outputMapPath = path.resolve(wd, outputMapPath)
        outputMap = JSON.parse(fs.readFileSync(outputMapPath, {encoding: "utf8"}))

        // temporary throw function for compact throwing
        const throwErr = (key) => {
            throw new Error(`In the provided outputMap the key "${key}" is invalid or missing!`)
        }

        // verify the outputMap is valid by checking if all keys are present
        validOutputMapKeys.forEach((key) => {
            if( typeof outputMap[key] !== "string" ){ throwErr(key) }
        })

        // use directory of outputMap as working directory for output files as paths are relative to it
        wd = path.dirname(outputMapPath) 
        
    } else {
        outputMap = defaultOutputMap
    }

    return resolveOutputPaths(outputMap, wd)
}

//###########################################################
export const getMappingsPath = (mappingFile) => {
    return path.resolve(contentMappingsDir, mappingFile)
}

export const getDynamicContentPath = (dynamicContentFile) => {
    return path.resolve(dynamicContentDir, dynamicContentFile)
}

//###########################################################
export const getMetaDataPath = () => { return metaDataPath }
export const getDocumentHeadMustachePath = () => { return documentHeadMustachePath }
export const getBodyMustachePath = () => { return bodyMustachePath }
export const getDocumentHeadPugPath = () => { return documentHeadPugPath }
export const getBodyPugPath = () => { return bodyPugPath }
export const getStaticContentPath = () => { return staticContentPath }
export const getScriptPath = () => { return scriptPath }
export const getStylePath = () => { return stylePath }

//###########################################################
export const getInputFilePath = () => { return inputFilePath }

//#endregion
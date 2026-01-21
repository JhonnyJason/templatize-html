/*###########################################################
# The Main Process 

This Modules executes the full pipeline
- Read input file <pagename>.html
- Extract and write script.js + style.css
-  


###########################################################*/

//###########################################################
import fs from "node:fs"

//###########################################################
import * as fUtl from "./fileutils.js"
import { dissect } from "./htmlslicer.js"
import { templatize } from "./templatizer.js"

//###########################################################
let cfg = null

//###########################################################
export const initialize = async (config) => {
    cfg = config
}

//###########################################################
const readFile = (path) => { return fs.readFileSync(path, {encoding: "utf8"}) }

//###########################################################
export const execute = async () => {

    const inputHTML = fUtl.readInputFile()
    
    const { htmlOnly, script, style } = dissect(inputHTML)
    fUtl.writeScript(script)
    fUtl.writeStyle(style)
    
    const result = templatize(htmlOnly)
    const headChanged = fUtl.writeHeadMustache(result.documentHead)
    const bodyChanged = fUtl.writeBodyMustache(result.body)
    const staticChange = fUtl.writeStaticContent(result.staticContent)
    const metaChanged = fUtl.writeMappingsFile("meta.json", result.meta)
    const dynamicChanged = {}
    for (const [id, content] of Object.entries(result.dynamicContent)) {
        dynamicChanged[id] = fUtl.writeDynamicContentFile(id + ".json", content)
    }

    // TODO: further pipeline steps
    // - Dynamic Content Check
    // - AutoMerge Contents 
    // - Render and write out language Files

}

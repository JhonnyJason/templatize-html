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

    // TODO: F5-F8 pipeline steps
}

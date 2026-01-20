//###########################################################
import * as ca from "./cliargument.js"
import * as mp from "./mainprocessmodule.js"
import * as pth from "./pathmodule.js"

//###########################################################
export const cliStartup = async () => {
    const e = await ca.exctractArguments() // also validates arguments
    await pth.pathSetup(e.targetFilePath, e.outputMapPath)
    await mp.execute()
    console.log("successful run!")
}

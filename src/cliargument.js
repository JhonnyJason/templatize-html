/*###########################################################
# CLI Arguments

This Modules extracts the CLI arguments as an usable Object.
It also ensures that the required parameters are provided.

###########################################################*/


//###########################################################
const getInputPath = () => {
    return process.argv[2] || ""
}

const getOutputMapPath = () => {
    return process.argv[3] || null
}

//###########################################################
export const exctractArguments = async () => {
    const targetFilePath = getInputPath()
    if(targetFilePath === "") { throw new Error("No targetFile provided!") }

    const outputMapPath = getOutputMapPath()
    return { targetFilePath, outputMapPath }
}
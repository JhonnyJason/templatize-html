/*###########################################################
# HTML Slicer

Extracts style and script content from HTML, returning
separated parts for further processing.

NOT a module - no initialize function.
###########################################################*/

//###########################################################
/**
 * Dissect HTML content into separated parts
 * @param {string} htmlContent - Raw HTML content
 * @returns {{htmlOnly: string, script: string, style: string}}
 */
export const dissect = (htmlContent) => {
    const styleStart = htmlContent.indexOf("<style>")
    const styleEnd = htmlContent.indexOf("</style>")
    const scriptStart = htmlContent.indexOf("<script>")
    const scriptEnd = htmlContent.indexOf("</script>")

    // Extract style content
    let style = ""
    if (styleStart !== -1 && styleEnd !== -1) {
        style = htmlContent.slice(styleStart + 7, styleEnd) // "<style>".length == 7
    }

    // Extract script content
    let script = ""
    if (scriptStart !== -1 && scriptEnd !== -1) {
        script = htmlContent.slice(scriptStart + 8, scriptEnd) // "<script>".length == 8
    }

    // Build HTML without style/script blocks
    const segments = []
    let cursor = 0

    if (styleStart !== -1 && styleEnd !== -1) {
        segments.push(htmlContent.slice(cursor, styleStart))
        cursor = styleEnd + 8 // "</style>".length == 8
    }

    if (scriptStart !== -1 && scriptEnd !== -1) {
        segments.push(htmlContent.slice(cursor, scriptStart))
        cursor = scriptEnd + 9 // "</script>".length == 9
    }

    segments.push(htmlContent.slice(cursor))

    const htmlOnly = segments.join("")

    return { htmlOnly, script, style }
}

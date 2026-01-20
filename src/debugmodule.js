//###########################################################
// TODO: debug/logging utilities

//###########################################################
let cfg = null
let debugEnabled = false

//###########################################################
export const initialize = async (config) => {
    cfg = config
    debugEnabled = process.env.DEBUG === 'true'
}

//###########################################################
export const log = (...args) => {
    if (debugEnabled) console.log('[DEBUG]', ...args)
}

export const info = (...args) => {
    console.log(...args)
}

export const error = (...args) => {
    console.error('[ERROR]', ...args)
}

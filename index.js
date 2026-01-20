#!/usr/bin/env node
//###########################################################
import Modules from "./src/allmodules.js";

//###########################################################
import * as cfg from "./config.js";
import { cliStartup } from "./src/startup.js"

//###########################################################
const run = async function() {
    try {
        let m, n
        const promises = []
        for (n in Modules) { m = Modules[n]
            if (m.initialize != null) {
                promises.push(m.initialize(cfg))
            }
        }
        await Promise.all(promises)
        await cliStartup()
        return
    } catch (error) { 
        console.error(error) 
        process.exit(-1)
    }
}

//###########################################################
run()
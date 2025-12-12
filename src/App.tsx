import { useEffect, useState } from "react"
import { TypewriterText } from "./components/typewriter-text"
import { motion } from "motion/react"

function App() {
  const [name, setName] = useState("Jo")

  useEffect(() => {
    const readName = () => {
      const params = new URLSearchParams(window.location.search)
      const raw = params.get("name")
      const value = raw?.trim()
      if (value) {
        setName(value)
      }
    }

    readName()
    const onPopState = () => readName()
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [])

  return (
    <section className="w-screen h-screen flex flex-col items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, repeat: Infinity, repeatType: "loop", repeatDelay: 15 }}
        viewport={{ once: false }}
        className="flex flex-col rubik-dirt-regular"
      >
        <h6 className="text-[1.5rem] uppercase leading-normal">Good Evening,</h6>
        <h1 className="text-[8.6rem] uppercase leading-[1]">{name}!</h1>
      </motion.div>
      <TypewriterText
        text={`Let's Make Something Awesome Today`}
        duration={2000}
        delayLoop={15000}
        tag="p"
        className="cal-sans-regular text-[2rem] text-center"
        caretClassName="text-green-500 font-bold"
        caretSymbol="_"
        loop
        showCaret
      />
    </section>
  )
}

export default App

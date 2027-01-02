import { BrowserRouter, Routes, Route } from "react-router-dom";
import { StudioProvider } from "./context/StudioContext";
import { createLazyRoute } from "./lib/lazyRoute";
import MainLayout from "./layouts/MainLayout";
import Home from "./pages/Home";

const About = createLazyRoute(() => import("./pages/About"));
const Skills = createLazyRoute(() => import("./pages/Skills"));
const Projects = createLazyRoute(() => import("./pages/Projects"));
const Contact = createLazyRoute(() => import("./pages/Contact"));
const NotFound = createLazyRoute(() => import("./pages/NotFound"));

function App() {
  return (
    <StudioProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route index element={<Home />} />
            <Route path="/about" element={<About photo="/ayush-profile.jpeg" />} />
            <Route path="/skills" element={<Skills />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:slug" element={<Projects />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </StudioProvider>
  );
}

export default App;

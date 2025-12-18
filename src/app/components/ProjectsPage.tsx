import { ArrowUpRight } from "lucide-react";
import { ImageWithFallback } from "./figma/ImageWithFallback";

interface Project {
  id: number;
  title: string;
  description: string;
  technologies: string[];
  image: string;
  link: string;
}

const projects: Project[] = [
  {
    id: 1,
    title: "E-Commerce Platform",
    description:
      "A full-featured online shopping platform with product management, cart functionality, and secure checkout. Built with modern best practices and optimized performance.",
    technologies: ["Vue.js", "Node.js", "MongoDB", "Tailwind CSS"],
    image: "https://images.unsplash.com/photo-1727407209320-1fa6ae60ee05?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxlY29tbWVyY2UlMjBzaG9wcGluZ3xlbnwxfHx8fDE3NjU5OTg4NzV8MA&ixlib=rb-4.1.0&q=80&w=1080",
    link: "#",
  },
  {
    id: 2,
    title: "Analytics Dashboard",
    description:
      "Real-time analytics dashboard with interactive charts and data visualization. Features include custom reports, data export, and responsive design.",
    technologies: ["Nuxt.js", "Express.js", "Bootstrap"],
    image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkYXNoYm9hcmQlMjBhbmFseXRpY3N8ZW58MXx8fHwxNzY2MDE5MzI3fDA&ixlib=rb-4.1.0&q=80&w=1080",
    link: "#",
  },
  {
    id: 3,
    title: "Social Media App",
    description:
      "A modern social networking platform with real-time messaging, photo sharing, and user profiles. Includes advanced features like notifications and friend suggestions.",
    technologies: ["Vue.js", "Node.js", "MongoDB", "CSS3"],
    image: "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzb2NpYWwlMjBtZWRpYSUyMGFwcHxlbnwxfHx8fDE3NjYwMTQwNDB8MA&ixlib=rb-4.1.0&q=80&w=1080",
    link: "#",
  },
  {
    id: 4,
    title: "Mobile Banking App",
    description:
      "Secure mobile banking interface with account management, transfers, and transaction history. Designed with security and user experience as top priorities.",
    technologies: ["Nuxt.js", "Express.js", "JavaScript"],
    image: "https://images.unsplash.com/photo-1605108222700-0d605d9ebafe?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2JpbGUlMjBhcHAlMjBpbnRlcmZhY2V8ZW58MXx8fHwxNzY2MDUxNTU5fDA&ixlib=rb-4.1.0&q=80&w=1080",
    link: "#",
  },
  {
    id: 5,
    title: "Cloud Storage Solution",
    description:
      "Enterprise-grade cloud storage platform with file management, sharing capabilities, and team collaboration features. Scalable and secure architecture.",
    technologies: ["Vue.js", "Node.js", "MongoDB", "Tailwind CSS"],
    image: "https://images.unsplash.com/photo-1667984390538-3dea7a3fe33d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjbG91ZCUyMHRlY2hub2xvZ3l8ZW58MXx8fHwxNzY2MDM1Njc0fDA&ixlib=rb-4.1.0&q=80&w=1080",
    link: "#",
  },
  {
    id: 6,
    title: "Portfolio Builder",
    description:
      "Interactive portfolio website builder allowing users to create stunning portfolios without coding. Features drag-and-drop interface and multiple templates.",
    technologies: ["Nuxt.js", "Express.js", "HTML5", "Bootstrap"],
    image: "https://images.unsplash.com/photo-1676799910963-3932099f67e5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjB3ZWIlMjBkZXZlbG9wbWVudHxlbnwxfHx8fDE3NjU5OTYwNDN8MA&ixlib=rb-4.1.0&q=80&w=1080",
    link: "#",
  },
];

export function ProjectsPage() {
  return (
    <div className="pt-20 min-h-screen">
      {/* Header */}
      <section className="py-20 px-6 text-center">
        <div className="container mx-auto max-w-4xl">
          <h1 className="text-4xl md:text-6xl font-bold mb-6">Featured Projects</h1>
          <p className="text-lg md:text-xl text-muted-foreground">
            A collection of my recent work showcasing expertise in fullstack development, UI/UX design, and modern web
            technologies.
          </p>
        </div>
      </section>

      {/* Projects Grid */}
      <section className="pb-20 px-6">
        <div className="container mx-auto max-w-7xl">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {projects.map((project) => (
              <div
                key={project.id}
                className="group bg-card border border-border rounded-2xl overflow-hidden hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 hover:-translate-y-2"
              >
                <div className="relative aspect-video overflow-hidden bg-muted">
                  <ImageWithFallback
                    src={project.image}
                    alt={project.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-card via-card/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </div>

                <div className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-xl font-semibold group-hover:text-primary transition-colors">
                      {project.title}
                    </h3>
                    <a
                      href={project.link}
                      className="text-muted-foreground hover:text-primary transition-colors"
                      aria-label={`View ${project.title}`}
                    >
                      <ArrowUpRight className="w-5 h-5" />
                    </a>
                  </div>

                  <p className="text-muted-foreground mb-4 line-clamp-3">{project.description}</p>

                  <div className="flex flex-wrap gap-2">
                    {project.technologies.map((tech, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 text-sm bg-primary/10 text-primary rounded-md border border-primary/20"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

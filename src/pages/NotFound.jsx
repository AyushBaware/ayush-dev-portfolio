import Container from "../components/ui/Container";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";

export default function NotFound() {
  return (
    <Container as="section" className="pointer-events-auto flex min-h-[70vh] flex-col items-start justify-center py-20">
      <p className="font-mono text-sm font-medium text-[var(--accent)]">404</p>
      <PageHeader
        title="Page not found"
        description="The page you are looking for does not exist or may have moved."
        className="mt-2"
      />
      <Button to="/" variant="primary" className="mt-8">
        Back to home
      </Button>
    </Container>
  );
}

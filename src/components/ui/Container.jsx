export default function Container({ as = "div", className = "", children, ...props }) {
  const Tag = as;
  return (
    <Tag
      className={`mx-auto w-full max-w-[1200px] px-5 sm:px-8 ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}

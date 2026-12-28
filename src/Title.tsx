type TitleProps = {
  as?: "h1" | "h2" | "h3";
  lines: string[];
  label?: string;
};

export function Title({
  as: Heading = "h2",
  lines,
  label = lines.join(" "),
}: TitleProps) {
  return (
    <Heading className="title" aria-label={label}>
      {lines.map((line) => (
        <span className="aperture" aria-hidden="true" key={line}>
          <span className="word">
            {Array.from(line.toUpperCase(), (letter, index) => (
              <span className="glyph" key={index}>
                {letter}
              </span>
            ))}
          </span>
        </span>
      ))}
    </Heading>
  );
}

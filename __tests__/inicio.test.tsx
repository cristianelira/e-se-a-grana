import Inicio from "@/app/index";
import { render, screen } from "@testing-library/react-native";

test("a tela inicial mostra o nome do app", async () => {
  await render(<Inicio />);
  screen.getByText("E se a grana?");
});

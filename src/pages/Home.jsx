import Loaded from "../components/Loaded";
import Page from "../components/Page";
import { useSession } from "../context/Session";
import { useData } from "../hooks/useData";
import HomeAdult from "./HomeAdult";
import HomeTeen from "./HomeTeen";

function Home() {
  const { user } = useSession();
  const home = useData("/home");
  const title = `Hi ${user.name.split(" ")[0]}`;

  if (home.data) {
    const Screen = home.data.type === "teen" ? HomeTeen : HomeAdult;
    return <Screen title={title} home={home.data} state={home} />;
  }
  return (
    <Page title={title} name="Home" addButton={false} layout="home">
      <Loaded state={home}>{() => null}</Loaded>
    </Page>
  );
}

export default Home;

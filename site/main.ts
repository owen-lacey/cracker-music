import { mount } from "svelte";
import { preload } from "../src/player";
import App from "./App.svelte";
import "./app.css";

mount(App, { target: document.getElementById("app")! });
preload();

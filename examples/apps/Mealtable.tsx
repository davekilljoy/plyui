import { flushSync } from "react-dom";
import {
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import {
  Button,
  useSwipeNavigation,
  useShortcuts,
  Pager,
  RecordDialog,
  FormDialog,
  FieldGroup,
  ContentTransition,
  ToggleAction,
  VersionHistory,
  versionHistory,
  LayoutGroup,
  useCollection,
  useViewState,
  useSelection,
  useFocusRestore,
  useUndo,
  UndoAction,
  ActiveFilters,
  FilterBar,
  SortMenu,
  SelectionToolbar,
  CollectionView,
  ResponsiveShelf,
  tablePage,
  tableRows,
  type TableQuery,
  ActionBar,
  AdaptiveToolbar,
  AppShell,
  CalendarMonth,
  DataTable,
  Stepper,
  Disclosure,
  Checkbox,
  PageTransition,
  transitionPage,
  TransitionImage,
  Progress,
  RadioGroup,
  Chip,
  Field,
  formatDay,
  shiftDate,
} from "@davekilljoy/plyui/react";
import {
  CalendarDays,
  Bookmark,
  ChefHat,
  ShoppingBasket,
  ArrowLeftRight,
  Clock3,
  Plus,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Check,
  Star,
  BookOpen,
  Users,
  CalendarRange,
} from "lucide-react";
import { recipes, images, collect, type Recipe, type Meal } from "./meals";
import "./mealtable.css";

function Tomato() {
  return (
    <svg viewBox="0 0 40 40" width="35" height="35" aria-hidden="true">
      <path
        fill="currentColor"
        d="M19 9C4 5-3 19 5 31c6 9 24 10 30-1 7-12-1-25-16-21Z"
      />
      <path
        d="M21 10q-4-6-12-5l5 5-9 3q6 3 12 1l3 6 3-6q6 2 12-1l-9-3 5-6q-6 1-10 6Z"
        fill="white"
      />
      <path
        d="M20 11Q18 5 21 2"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
const routes = [
  ["Plan", CalendarDays],
  ["Recipes", BookOpen],
  ["Shopping", ShoppingBasket],
] as const;
const days = (date: string) => formatDay(date, { weekday: "long" });
const shortDate = (date: string) =>
  formatDay(date, { month: "short", day: "numeric" });
const minutes = (r: Recipe) => r.prep + r.cook;
const close = (el: HTMLElement) => el.closest("dialog")?.close();
const toggle = <T,>(list: T[], id: T) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
function Cook({
  dish,
  from,
  trigger,
  done,
  finish,
  items,
}: {
  items: ReturnType<typeof collect>;
  dish: Recipe;
  from: number;
  trigger?: ReactNode;
  done: boolean;
  finish: () => void;
}) {
  const [step, go] = useState(from),
    [active, setActive] = useState(false);
  const total = dish.steps.length;
  const [direction, setDirection] = useState<"back" | "forward">("forward");
  const advance = (delta: number) => {
    setDirection(delta > 0 ? "forward" : "back");
    go((s) => Math.max(0, Math.min(total - 1, s + delta)));
  };
  const paging = useSwipeNavigation<HTMLDivElement>(advance, active);
  useShortcuts(
    { ArrowLeft: () => advance(-1), ArrowRight: () => advance(1) },
    paging,
    active,
  );
  const title = dish.steps[step][0];
  return (
    <RecordDialog
      title={dish.title}
      footer={
        <div className="line mt-cook-actions" data-ply-size="lg">
          <Button disabled={!step} onClick={() => advance(-1)}>
            <ChevronLeft />
            Back
          </Button>
          <Button
            kind="accent"
            effect="pulse"
            onClick={(e) => {
              if (step === total - 1) {
                finish();
                close(e.currentTarget);
              } else advance(1);
            }}
          >
            {step === total - 1
              ? done
                ? "Done"
                : "Finish cooking"
              : "Next step"}
            {step === total - 1 ? <Check /> : <ChevronRight />}
          </Button>
        </div>
      }
      onOpen={() => setActive(true)}
      onClose={() => {
        setActive(false);
        go(from);
      }}
      triggerProps={
        trigger
          ? { kind: "accent", effect: "glint", className: "mt-start" }
          : { className: "mt-step" }
      }
      trigger={
        <span className="mt-hit">
          {trigger ?? (
            <>
              <span className="mt-number">{from + 1}</span>
              <span>
                <b>{dish.steps[from][0]}</b>
                {dish.steps[from][1]}
              </span>
            </>
          )}
        </span>
      }
    >
      <div ref={paging} className="mt-cook">
        <Progress label="Recipe progress" value={step + 1} max={total} />
        <ContentTransition
          className="mt-cue"
          contentKey={step}
          preset={direction}
          aria-live="polite"
        >
          <small>
            Step {step + 1} of {total}
          </small>
          <h3>{title}</h3>
          <p>{dish.steps[step][1]}</p>
        </ContentTransition>
        <Disclosure label="Ingredients">
          {items.map((item) => (
            <div className="line mt-cook-item" key={item.key}>
              <span className="grow">{item.name}</span>
              {item.quantity}
            </div>
          ))}
        </Disclosure>
      </div>
    </RecordDialog>
  );
}
function Groceries({
  list,
  checked,
  mark,
  edits,
  edit,
  removed,
  hide,
}: {
  removed: string[];
  hide: import("react").Dispatch<import("react").SetStateAction<string[]>>;
  list: ReturnType<typeof collect>;
  checked: string[];
  mark: (v: string[]) => void;
  edits: Record<string, string>;
  edit: (v: Record<string, string>) => void;
}) {
  const [only, filter] = useState(false);
  const [table, changeTable] = useState<TableQuery>({
    search: "",
    direction: "asc",
    page: 0,
  });
  const undo = useUndo(),
    pendingKey = useRef<string | null>(null);
  const searchRoot = useRef<HTMLElement>(null);
  const active = list.filter((r) => !removed.includes(r.key));
  const count = active.filter((i) => checked.includes(i.key)).length;
  const excluded = list.filter((r) => removed.includes(r.key));
  const matching = tableRows(
    active.filter((r) => !only || !checked.includes(r.key)),
    [
      { name: "Ingredient", value: (r) => r.name },
      { name: "Quantity", value: (r) => edits[r.key] || r.quantity },
    ],
    table.search,
    table.sort === "0" ? 0 : -1,
    table.direction === "asc" ? 1 : -1,
  );
  const { start, end } = tablePage(matching.length, table.page, 9);
  const visible = matching.slice(start, end);
  const selection = useSelection(
    visible.map((r) => r.key),
    { selected: checked, onChange: mark },
  );
  function restore(key: string) {
    if (pendingKey.current === key) {
      pendingKey.current = null;
      undo.clear();
    }
    hide((prev) => prev.filter((k) => k !== key));
  }
  function resetSearch() {
    changeTable({ ...table, search: "", page: 0 });
    filter(false);
    searchRoot.current
      ?.querySelector<HTMLInputElement>("input[type=search]")
      ?.focus();
  }
  return (
    <section ref={searchRoot} className="mt-shopping lift">
      <div className="mt-heading">
        <h1 tabIndex={-1} data-page-focus="">
          Shopping list
        </h1>
        <p>
          {count} of {active.length} items picked up
        </p>
      </div>
      <Progress
        label="Shopping progress"
        value={count}
        max={Math.max(1, active.length)}
      />
      <FilterBar label="Grocery filters" className="line mt-toolbar">
        <Chip
          selected={only}
          onClick={() => {
            filter(!only);
            changeTable({ ...table, page: 0 });
          }}
        >
          Still needed
        </Chip>
        <AdaptiveToolbar label="Shopping actions">
          <Button
            kind="quiet"
            data-priority="10"
            disabled={!visible.length || selection.all}
            onClick={() => selection.setVisible(true)}
          >
            Check page
          </Button>
          <Button
            kind="quiet"
            disabled={!selection.visible.length}
            onClick={() => selection.setVisible(false)}
          >
            Uncheck page
          </Button>
        </AdaptiveToolbar>
      </FilterBar>
      <SelectionToolbar
        returnFocus={() =>
          searchRoot.current
            ?.querySelector<HTMLInputElement>("input[type=search]")
            ?.focus()
        }
        count={count}
        visibleCount={selection.visible.length}
        clear={() => mark(checked.filter((k) => removed.includes(k)))}
        label="Checked groceries"
      />
      <UndoAction history={undo} />
      <DataTable
        label="Groceries"
        compact
        rowKey={(r) => r.key}
        pageSize={9}
        query={table}
        onQueryChange={changeTable}
        rows={visible}
        totalRows={matching.length}
        noMatches={
          <CollectionView
            count={0}
            filtered
            noMatches="No groceries match your search."
            onReset={resetSearch}
          />
        }
        empty={
          <CollectionView
            count={0}
            filtered={only && !!active.length}
            empty="No groceries on this list."
            noMatches="Everything picked up."
            resetLabel="Show all groceries"
            onReset={resetSearch}
          />
        }
        columns={[
          {
            name: "Ingredient",
            value: (r) => r.name,
            render: (r) => (
              <Checkbox
                label={r.name}
                checked={checked.includes(r.key)}
                onChange={() => selection.toggle(r.key)}
              />
            ),
          },
          {
            name: "Quantity",
            align: "end",
            width: "36%",
            sortable: false,
            value: (r) => edits[r.key] || r.quantity,
            render: (r) => (
              <FormDialog
                formClassName="mt-form"
                saveLabel="Save quantity"
                onSave={(data) => {
                  const value = String(data.get("quantity")).trim();
                  if (!value)
                    return { field: "quantity", message: "Enter a quantity." };
                  edit({ ...edits, [r.key]: value });
                }}
                title={r.name}
                trigger={edits[r.key] || r.quantity}
                triggerProps={{
                  kind: "quiet",
                  size: "sm",
                  "aria-label":
                    (edits[r.key] || r.quantity) + " · Edit " + r.name,
                }}
              >
                <Field
                  label="Quantity"
                  name="quantity"
                  defaultValue={edits[r.key] || r.quantity}
                  maxLength={24}
                  required
                />
                <Button
                  kind="danger"
                  onClick={(e) => {
                    close(e.currentTarget);
                    hide([...removed, r.key]);
                    pendingKey.current = r.key;
                    undo.offer("Removed " + r.name, () => restore(r.key));
                    searchRoot.current
                      ?.querySelector<HTMLInputElement>("input[type=search]")
                      ?.focus({ preventScroll: true });
                  }}
                >
                  Remove from list
                </Button>
              </FormDialog>
            ),
          },
        ]}
      />
      {excluded.length > 0 && (
        <Disclosure label={"Removed items (" + excluded.length + ")"}>
          {excluded.map((row) => (
            <div key={row.key} className="line mt-row">
              <span className="grow" style={{ textAlign: "start" }}>
                {row.name}
              </span>
              <Button size="sm" onClick={() => restore(row.key)}>
                Restore
              </Button>
            </div>
          ))}
        </Disclosure>
      )}
    </section>
  );
}
const defaultStart = "2026-12-21";
function linkedRecipe() {
  const match = /^#recipe-(\d+)$/.exec(location.hash);
  return match && Number(match[1]) < recipes.length ? Number(match[1]) : null;
}
export default function Mealtable() {
  const returning = useFocusRestore(),
    recipeSearch = useRef<HTMLInputElement>(null);
  const [sort, sortBy] = useViewState<string>("ordering", "plan", {
    namespace: "mealtable.recipes",
    storage: "session",
    validate: (v): v is string => v === "plan" || v === "name" || v === "time",
  });
  const [view, show] = useState(
      location.hash === "#recipes" || linkedRecipe() !== null
        ? "Recipes"
        : "Plan",
    ),
    [week, setWeek] = useState(defaultStart),
    [date, setDate] = useState(defaultStart);
  const [plan, update] = useState<Meal[]>(
    [0, 1, 2, 3, 4].map((recipe) => ({ recipe, servings: 4 })),
  );
  const [book, setBook] = useState(recipes),
    [index, pick] = useState(0),
    [saved, save] = useState([1, 2, 4]),
    [done, complete] = useState<number[]>([]),
    [checked, mark] = useState<string[]>([]),
    [edits, edit] = useState<Record<string, string>>({}),
    [prep, check] = useState<string[]>([]);
  const [serves, scale] = useState(4),
    [count, setCount] = useState(5),
    [style, choose] = useState("Variety"),
    [favorites, filter] = useState("All"),
    [query, search] = useState(""),
    [selected, open] = useState<number | null>(linkedRecipe);
  const [ratings, rate] = useState<Record<string, number>>({}),
    [history] = useState(() => book.map(() => versionHistory<Recipe>()));
  const meal = plan[index],
    id = selected ?? meal.recipe,
    dish = book[id],
    portion = selected === null ? meal.servings : serves,
    day = shiftDate(week, index);
  const [removed, hide] = useState<string[]>([]);
  const list = collect(plan, book);
  useEffect(() => {
    // An override only applies to the quantity the shopper reviewed.
    const valid = new Set(collect(plan, book).map((item) => item.key));
    mark((keys) => keys.filter((k) => valid.has(k)));
    hide((keys) => keys.filter((k) => valid.has(k)));
    edit((current) =>
      Object.fromEntries(Object.entries(current).filter(([k]) => valid.has(k))),
    );
  }, [plan, book]);
  const items = collect([{ recipe: id, servings: portion }], book);
  const shoppingLeft = list.filter(
    (x) => !checked.includes(x.key) && !removed.includes(x.key),
  ).length;
  const move = (d: number) => {
    if (document.querySelector("dialog[open]")) return;
    pick((i) => (i + d + plan.length) % plan.length);
  };
  const paging = useSwipeNavigation<HTMLElement>(move, view === "Plan");
  useShortcuts(
    { ArrowLeft: () => move(-1), ArrowRight: () => move(1) },
    undefined,
    view === "Plan",
  );
  function drill(el: HTMLElement, next: number | null) {
    if (next !== null) {
      returning.capture(el);
      window.history.replaceState({}, "", "#recipes");
      window.history.pushState({ fromGallery: true }, "", "#recipe-" + next);
    } else if (window.history.state?.fromGallery) {
      window.history.back();
      return;
    } else window.history.replaceState({}, "", "#recipes");
    changeRecipe(el, next);
  }
  function changeRecipe(el: HTMLElement, next: number | null) {
    void transitionPage(
      el,
      () => {
        if (
          linkedRecipe() !== next ||
          (next === null && location.hash !== "#recipes")
        )
          return;
        flushSync(() => {
          show("Recipes");
          open(next);
        });
        if (next === null) returning.restore(document, recipeSearch.current);
        else window.scrollTo(0, 0);
      },
      next === null ? "back" : "forward",
    );
  }
  useEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    const restore = () => {
      const next = linkedRecipe();
      if (next !== null || location.hash === "#recipes")
        changeRecipe(document.querySelector<HTMLElement>(".mt")!, next);
    };
    window.addEventListener("popstate", restore);
    return () => {
      window.removeEventListener("popstate", restore);
      window.history.scrollRestoration = previous;
    };
  }, []);
  const navigate = (v: string) => {
    if (location.hash === "#recipes" || linkedRecipe() !== null)
      window.history.replaceState({}, "", location.pathname + location.search);
    returning.clear();
    show(v);
    open(null);
    window.scrollTo(0, 0);
  };
  function select(i: number) {
    pick(i);
    navigate("Plan");
  }
  function setPortion(n: number) {
    if (selected !== null) scale(n);
    else update(plan.map((m, i) => (i === index ? { ...m, servings: n } : m)));
  }
  function swap(n: number) {
    update(plan.map((m, i) => (i === index ? { ...m, recipe: n } : m)));
    complete(done.filter((x) => x !== index));
    navigate("Plan");
  }
  const finished = selected === null && done.includes(index);
  const finish = () => {
    if (selected === null && !finished) complete([...done, index]);
  };
  const endDay = shiftDate(week, plan.length - 1);
  function generate() {
    const available = book.map((_, i) => i);
    if (style === "Quick")
      available.sort((a, b) => minutes(book[a]) - minutes(book[b]));
    if (style === "Variety")
      available.push(
        ...available.splice(0, (plan[0].recipe + 2) % book.length),
      );
    const next = available
      .slice(0, count)
      .map((recipe) => ({ recipe, servings: serves }));
    update(next);
    pick(0);
    setWeek(date);
    complete([]);
    mark([]);
    hide([]);
    edit({});
    check([]);
    navigate("Plan");
  }
  const nav = (
    <nav aria-label="Main">
      {routes.map(([name, Icon]) => (
        <Button
          key={name}
          kind="quiet"
          aria-pressed={view === name}
          onClick={() => navigate(name)}
        >
          <Icon />
          {name}
          {name === "Shopping" && (
            <span className="mt-count">{shoppingLeft}</span>
          )}
        </Button>
      ))}
    </nav>
  );
  const make = (
    <RecordDialog
      title="New plan"
      footer={
        <Button
          kind="accent"
          effect="glint"
          onClick={(e) => {
            close(e.currentTarget);
            generate();
          }}
        >
          Create plan
        </Button>
      }
      sheet
      trigger={
        <>
          <Plus />
          New plan
        </>
      }
      triggerProps={{ className: "mt-add", kind: "solid" }}
    >
      <div className="mt-form">
        <p>Choose a start date for your dinners.</p>
        <CalendarMonth date={date} onDateChange={setDate} />
        <div className="line">
          Dinners
          <Stepper
            label="dinners"
            min={1}
            max={7}
            value={count}
            onChange={setCount}
          />
        </div>
        <div className="line">
          Servings
          <Stepper
            label="default servings"
            min={1}
            max={12}
            value={serves}
            onChange={scale}
          />
        </div>
        <RadioGroup
          label="Plan style"
          segmented
          options={["Variety", "Quick"]}
          value={style}
          onChange={choose}
        />
        <p>
          The new plan replaces this week and resets your shopping list.{" "}
          {style === "Quick"
            ? "Quick puts shorter recipes first."
            : "Variety rotates through the sample recipes."}
        </p>
      </div>
    </RecordDialog>
  );
  const sidebar = (
    <div className="mt-menu">
      <div className="line mt-menuhead">
        <h2>Meal plan</h2>
        <span>{plan.length} dinners</span>
      </div>
      <div className="line mt-when">
        <CalendarRange />
        {shortDate(week)} – {shortDate(endDay)}
      </div>
      <div className="mt-week">
        {plan.map((m, i) => (
          <button
            key={i}
            className="line mt-day"
            type="button"
            aria-current={i === index ? "date" : undefined}
            onClick={(e) => {
              close(e.currentTarget);
              select(i);
            }}
          >
            <img src={images[m.recipe].src} alt="" />
            <span className="grow">
              <small>{days(shiftDate(week, i))}</small>
              <b>{book[m.recipe].short}</b>
              <span>{minutes(book[m.recipe])} min</span>
            </span>
            {done.includes(i) ? (
              <Check />
            ) : i === index ? (
              <ChevronRight />
            ) : null}
          </button>
        ))}
      </div>
      <Button
        className="mt-list"
        onClick={(e) => {
          close(e.currentTarget);
          navigate("Shopping");
        }}
      >
        <ShoppingBasket />
        Shopping list <span className="grow" />
        {shoppingLeft}
        <ChevronRight />
      </Button>
    </div>
  );
  const bookmark = (n: number, overArt = false) => {
    return (
      <ToggleAction
        overlay={overArt}
        focusFallback={() => recipeSearch.current}
        kind="quiet"
        data-icon
        effect="pulse"
        aria-label={saved.includes(n) ? "Unsave recipe" : "Save recipe"}
        pressed={saved.includes(n)}
        onChange={() => save(toggle(saved, n))}
      >
        <Bookmark fill={saved.includes(n) ? "currentColor" : "none"} />
      </ToggleAction>
    );
  };
  const { items: matches } = useCollection(
    book.map((_, i) => i),
    {
      query,
      text: (i) => book[i].title,
      filter: (i) => favorites === "All" || saved.includes(i),
      compare:
        sort === "name"
          ? (a, b) => book[a].title.localeCompare(book[b].title)
          : sort === "time"
            ? (a, b) => minutes(book[a]) - minutes(book[b])
            : undefined,
    },
  );
  const resetRecipes = () => {
    search("");
    filter("All");
    recipeSearch.current?.focus();
  };
  const gallery = (
    <section className="mt-library lift">
      <div className="mt-heading">
        <h1 tabIndex={-1} data-page-focus="">
          Recipes
        </h1>
        <SortMenu
          label="Recipe order"
          value={sort}
          onChange={sortBy}
          options={[
            { label: "Original order", value: "plan" },
            { label: "Title A–Z", value: "name" },
            { label: "Quickest first", value: "time" },
          ]}
        />
      </div>
      <FilterBar label="Recipe filters" className="line mt-find">
        <RadioGroup
          segmented
          options={["All", "Saved"]}
          label="Collection"
          value={favorites}
          onChange={filter}
        />
        <input
          type="search"
          className="ply-input"
          ref={recipeSearch}
          aria-label="Search recipes"
          placeholder="Search recipes"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </FilterBar>
      <ActiveFilters
        filters={[
          ...(query
            ? [{ id: "query", label: query, remove: () => search("") }]
            : []),
          ...(favorites === "Saved"
            ? [
                {
                  id: "saved",
                  label: "Saved only",
                  remove: () => filter("All"),
                },
              ]
            : []),
        ]}
        clear={resetRecipes}
        returnFocus={() => recipeSearch.current?.focus()}
      />
      <CollectionView
        count={matches.length}
        total={book.length}
        filtered={!!query || favorites === "Saved"}
        noMatches={
          query
            ? "No recipes match this search."
            : "Save a recipe to see it here."
        }
        resetLabel="Show all recipes"
        onReset={resetRecipes}
      >
        <LayoutGroup>
          <ResponsiveShelf
            label="Recipe results"
            minTileWidth={265}
            gap={22}
            className="mt-book"
          >
            {matches.map((i) => (
              <div key={i} data-ply-layout={"recipe-" + i}>
                <button
                  data-ply-key={"recipe-" + i}
                  data-recipe-index={i}
                  onClick={(e) => drill(e.currentTarget, i)}
                >
                  <img
                    style={{ viewTransitionName: "recipe-" + i }}
                    data-ply-layout={i}
                    src={images[i].src}
                    alt=""
                  />
                  <b>{book[i].title}</b>
                  <small>{minutes(book[i])} min</small>
                </button>
                {bookmark(i, true)}
              </div>
            ))}
          </ResponsiveShelf>
        </LayoutGroup>
      </CollectionView>
    </section>
  );
  function revise(r: Recipe) {
    setBook(book.map((v, i) => (i === id ? r : v)));
    check(prep.filter((k) => !k.startsWith(id + ":")));
  }
  const actions = (
    <ActionBar label="Recipe actions" className="line mt-actions">
      <Cook
        items={items}
        from={0}
        dish={dish}
        done={finished}
        finish={finish}
        trigger={
          <>
            <ChefHat />
            {finished ? "Cook again" : "Start cooking"}
          </>
        }
      />
      {selected === null ? (
        <RecordDialog
          sheet="bottom"
          title={"Swap " + days(day) + "’s dinner"}
          trigger={
            <>
              <ArrowLeftRight />
              Swap
            </>
          }
          triggerProps={{ className: "mt-swap" }}
        >
          <div className="mt-options">
            {book.map((r, i) =>
              i === id ? null : (
                <button
                  key={r.id}
                  className="line"
                  onClick={(e) => {
                    close(e.currentTarget);
                    swap(i);
                  }}
                >
                  <img alt="" src={images[i].src} />
                  <span className="grow">{r.title}</span>
                  <small>{minutes(r)} min</small>
                </button>
              ),
            )}
          </div>
        </RecordDialog>
      ) : (
        <Button onClick={() => swap(id)}>Use on {days(day)}</Button>
      )}
      {bookmark(id)}
    </ActionBar>
  );
  const tune = (
    <FormDialog
      title="Adjust recipe"
      saveLabel="Save changes"
      formClassName="mt-form"
      onSave={(data) => {
        history[id].push(dish);
        revise({
          ...dish,
          ingredients: dish.ingredients.map(([name, , unit], i) => [
            name,
            Number(data.get(String(i))),
            unit,
          ]),
        });
      }}
      trigger={
        <>
          <SlidersHorizontal />
          Tune
        </>
      }
      triggerProps={{ kind: "quiet", size: "sm" }}
      sheet
    >
      <p>
        Set amounts for four servings. Changes also apply to the shopping list.
      </p>
      <FieldGroup legend="Ingredient quantities" columns={2}>
        {dish.ingredients.map(([name, v, unit], i) => (
          <Field
            key={name}
            label={name + " " + unit}
            type="number"
            required
            min={0.25}
            step={0.25}
            max={10000}
            name={String(i)}
            defaultValue={v}
          />
        ))}
      </FieldGroup>
      {history[id].current().length > 0 && (
        <Disclosure label="Previous versions">
          <VersionHistory
            versions={history[id].current()}
            onRestore={(_, i) => {
              const prior = history[id].restore(i);
              if (prior) revise(prior);
              document
                .querySelector<HTMLDialogElement>(".mt dialog[open]")
                ?.close();
            }}
          />
        </Disclosure>
      )}
    </FormDialog>
  );
  return (
    <main className="mt">
      <header className="mt-top">
        <button className="line mt-logo" onClick={() => navigate("Plan")}>
          <Tomato />
          mealtable
        </button>
        {nav}
        <div className="line mt-tools">{make}</div>
      </header>
      <PageTransition
        pageKey={view + (selected === null ? "" : "-detail")}
        direction={
          view === "Recipes"
            ? selected === null
              ? "back"
              : "forward"
            : "replace"
        }
      >
        {view === "Shopping" ? (
          <Groceries
            removed={removed}
            hide={hide}
            list={list}
            checked={checked}
            mark={mark}
            edits={edits}
            edit={edit}
          />
        ) : view === "Recipes" && selected === null ? (
          gallery
        ) : (
          <AppShell
            navigation={
              view === "Plan"
                ? {
                    title: "Week menu",
                    trigger: <CalendarDays />,
                    collapseAt: 1060,
                    width: "clamp(275px,23vw,328px)",
                    content: sidebar,
                  }
                : undefined
            }
          >
            {({ navigationToggle }) => (
              <div
                className={"mt-recipe " + (view === "Recipes" ? "mt-full" : "")}
              >
                {view === "Recipes" ? (
                  <Button
                    className="mt-back"
                    kind="quiet"
                    onClick={(e) => drill(e.currentTarget, null)}
                  >
                    <ChevronLeft />
                    Recipes
                  </Button>
                ) : (
                  <div className="line mt-date">
                    {navigationToggle}
                    <div className="grow">
                      {formatDay(day, {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                      })}
                      {done.includes(index) && <Check />}
                    </div>
                    <Pager
                      index={index}
                      count={plan.length}
                      loop
                      size="sm"
                      label="Dinners"
                      previous="Previous dinner"
                      next="Next dinner"
                      onChange={pick}
                    >
                      {null}
                    </Pager>
                  </div>
                )}
                <section className="mt-hero" ref={paging}>
                  <div
                    style={{ viewTransitionName: "recipe-" + id }}
                    data-ply-layout={id}
                  >
                    <TransitionImage
                      index={id}
                      images={images}
                      effect="dissolve"
                    />
                  </div>
                  <div className="mt-summary lift" key={id}>
                    <div className="line mt-meta">
                      <Clock3 />
                      {minutes(dish)} min <i />
                      <Users />
                      {portion} servings
                    </div>
                    <h1 tabIndex={-1} data-page-focus="">
                      {dish.title}
                    </h1>
                    <p>{dish.description}</p>
                    {actions}
                  </div>
                </section>
                <div className="mt-body lift" key={id}>
                  <section className="mt-ingredients">
                    <div className="line">
                      <h2 className="grow">Ingredients</h2>
                      {tune}
                    </div>
                    <div className="line mt-serves">
                      Servings
                      <Stepper
                        size="sm"
                        label="servings"
                        min={1}
                        max={12}
                        value={portion}
                        onChange={setPortion}
                      />
                    </div>
                    {items.map((r) => {
                      const key = id + ":" + r.key;
                      return (
                        <div key={key} className="line mt-row">
                          <Checkbox
                            label={r.name}
                            checked={prep.includes(key)}
                            onChange={() => check(toggle(prep, key))}
                          />
                          <span>{r.quantity}</span>
                        </div>
                      );
                    })}
                  </section>
                  <section className="mt-method">
                    <div className="line">
                      <h2 className="grow">Method</h2>
                      <small>
                        Prep {dish.prep} min &nbsp; · &nbsp; Cook {dish.cook}{" "}
                        min
                      </small>
                    </div>
                    {dish.steps.map(([title], i) => (
                      <Cook
                        items={items}
                        key={title}
                        dish={dish}
                        from={i}
                        done={finished}
                        finish={finish}
                      />
                    ))}
                    <div className="line mt-stars">
                      Make this again?{" "}
                      {Array.from({ length: 5 }, (_, i) => (
                        <Button
                          kind="quiet"
                          key={i}
                          data-icon
                          aria-label={"Rate " + (i + 1) + " out of 5"}
                          aria-pressed={ratings[id] === i + 1}
                          onClick={() => rate({ ...ratings, [id]: i + 1 })}
                        >
                          <Star
                            fill={ratings[id] > i ? "currentColor" : "none"}
                          />
                        </Button>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            )}
          </AppShell>
        )}
      </PageTransition>
    </main>
  );
}

import { render, fireEvent, cleanup } from "@marko/testing-library";
import { afterEach, beforeEach, describe, it, expect } from "vitest";
import { userEvent } from "vitest/browser";
import { createRenderBody } from "../../../common/test-utils/shared";
import * as mock from "../mock";
import template from "../index.marko";
import "../style";
afterEach(cleanup);

/** @type import("@marko/testing-library").RenderResult */
let component;

describe("given a basic breadcrumb", () => {
    const input = mock.Links;
    const firstItem = input.item[0];

    beforeEach(async () => {
        component = await render(template, input);
    });

    describe("when an <a> item is clicked", () => {
        beforeEach(async () => {
            await fireEvent.click(
                component.getByText(firstItem.renderBody.text),
            );
        });

        it("then it emits the select event with correct data", () => {
            expect(component.emitted("select")).has.length(1);
        });
    });
});

describe("button", () => {
    const input = mock.Buttons;
    const lastItem = input.item[input.item.length - 1];

    beforeEach(async () => {
        component = await render(template, input);
    });

    describe("when a <button> is clicked", () => {
        beforeEach(async () => {
            await fireEvent.click(
                component.getByText(lastItem.renderBody.text),
            );
        });

        it("then it does not emit the select event", () => {
            expect(component.emitted("select")).has.length(0);
        });
    });
});

it("updates overflow when the container resizes without a viewport resize", async () => {
    const container = document.createElement("div");
    container.style.width = "480px";
    document.body.append(container);

    const overflowLabel = "More breadcrumbs";
    const middleLabel = "Musical Instruments and Recording Equipment";
    const input = {
        ...mock.Links,
        a11yMenuButtonText: overflowLabel,
        item: [
            { href: "#home", renderBody: createRenderBody("Home") },
            { href: "#category", renderBody: createRenderBody(middleLabel) },
            { renderBody: createRenderBody("Guitars") },
        ],
    };

    try {
        const result = await render(template, input, { container });
        const middleItem = result.getByRole("link", { name: middleLabel });
        const viewportWidth = window.innerWidth;

        container.style.width = "180px";
        await expect.poll(() => middleItem.closest("li").hidden).toBe(true);

        expect(result.getByRole("link", { name: "Home" })).toBeVisible();
        expect(result.getByText("Guitars")).toBeVisible();

        const menuButton = result.getByRole("button", { name: overflowLabel });
        menuButton.focus();
        await userEvent.keyboard("{Enter}");
        await expect
            .poll(() => menuButton.getAttribute("aria-expanded"))
            .toBe("true");
        const overflowItem = result.getByRole("link", { name: middleLabel });
        await expect.poll(() => document.activeElement).toBe(overflowItem);
        await userEvent.keyboard("{Enter}");
        const selections = result.emitted("select");
        expect(selections).toHaveLength(1);
        expect(selections[0][0].el).toBe(overflowItem);

        await result.rerender({
            ...input,
            item: [
                input.item[0],
                { href: "#category", renderBody: createRenderBody("Music") },
                input.item[2],
            ],
        });
        expect(result.getByRole("link", { name: "Music" })).toBeVisible();

        await result.rerender(input);
        await expect
            .poll(() => result.queryByRole("link", { name: middleLabel }))
            .toBeNull();

        container.style.width = "480px";
        await expect
            .poll(() => result.queryByRole("link", { name: middleLabel }))
            .not.toBeNull();
        expect(
            result.queryByRole("button", { name: overflowLabel }),
        ).toBeNull();
        expect(window.innerWidth).toBe(viewportWidth);
    } finally {
        cleanup();
        container.remove();
    }
});

import React from "react";
import "./SwipeButtons.css";
import { useHistory } from "react-router-dom";

const BUTTONS = [
    { emoji: "↩️", label: "Volver",    action: "back",  cls: "btn--replay" },
    { emoji: "❌", label: "No",         action: "left",  cls: "btn--nope"   },
    { emoji: "⭐", label: "Super",      action: "up",    cls: "btn--super"  },
    { emoji: "❤️", label: "Like",       action: "right", cls: "btn--like"   },
    { emoji: "⚡", label: "Matches",    action: "chat",  cls: "btn--chat"   },
];

function SwipeButtons({ tinderRef }) {
    const history = useHistory();

    const handle = (action) => {
        if (action === "back") tinderRef?.current?.goBack();
        else if (action === "chat") history.push("/chat");
        else tinderRef?.current?.swipe(action);
    };

    return (
        <div className="swipeButtons">
            {BUTTONS.map(({ emoji, label, action, cls }) => (
                <button
                    key={action}
                    className={`swipeBtn ${cls}`}
                    onClick={() => handle(action)}
                >
                    <span className="swipeBtn__emoji">{emoji}</span>
                    <span className="swipeBtn__label">{label}</span>
                </button>
            ))}
        </div>
    );
}

export default SwipeButtons;

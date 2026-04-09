import { useState } from 'react';

function TestButton() {
  const [clicked, setClicked] = useState(false);

  const handleClick = () => {
    console.log('Button clicked!');
    setClicked(true);
  };

  return (
    <div>
      <button onClick={handleClick}>
        Click me
      </button>
      {clicked && <p>Button was clicked!</p>}
    </div>
  );
}

export default TestButton;
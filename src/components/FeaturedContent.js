import React from 'react';

const FeaturedContent = () => {
  return (
    <section className="featured-content">
      <div className="container">
        <div className="featured-item">
          <div className="featured-image">
            <img 
              src="https://images.unsplash.com/photo-1721907500444-9868cff0273e?w=600&auto=format&fit=crop&q=80&ixlib=rb-4.1.0" 
              alt="Toyota vehicle on road" 
              className="featured-img"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default FeaturedContent;
